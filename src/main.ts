import * as THREE from 'three';
import { loadFonts } from './art/fonts';
import { ItemFactory } from './art/items';
import { BRANDS } from './data/brands';
import { DESIGN } from './data/catalog';
import { SHOP } from './data/shops';
import { RARITY, rarityOf, type Item } from './data/item';
import { brandName, type MarketEvent } from './sim/market';
import { Game } from './sim/state';
import { saleColor } from './sim/stock';
import { Sfx } from './ui/sfx';
import './ui/styles.css';
import { UI, usd } from './ui/ui';
import { Displays, type Target } from './world/displays';
import { makePeople } from './world/people';
import { enter, EYE, Player } from './world/player';
import { Trophies } from './world/trophies';
import { Stage, type From } from './world/stage';
import { Store } from './world/store';

type Mode = 'title' | 'roam' | 'browse' | 'look' | 'phone' | 'modal';
const BASE = import.meta.env.BASE_URL;
const touch = matchMedia('(pointer: coarse)').matches;
document.body.classList.toggle('touch', touch);

const canvas = document.querySelector<HTMLCanvasElement>('#view')!;
const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' });
renderer.toneMapping = THREE.NeutralToneMapping;
renderer.toneMappingExposure = 1.08;
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFShadowMap;
renderer.shadowMap.autoUpdate = false;
const scene = new THREE.Scene();
scene.background = new THREE.Color('#cfd8dc');
const camera = new THREE.PerspectiveCamera(68, 1, 0.05, 60);
const sun = new THREE.DirectionalLight('#fff1dc', 1.35);
sun.position.set(1.5, 9, 3.2);
sun.castShadow = true;
sun.shadow.mapSize.set(touch ? 1024 : 2048, touch ? 1024 : 2048);
Object.assign(sun.shadow.camera, { left: -10.5, right: 10.5, top: 8.5, bottom: -8.5, near: 1, far: 14 });
sun.shadow.bias = -0.0006;
sun.shadow.normalBias = 0.012;
sun.shadow.radius = 3;
scene.add(sun);

const saved = Game.load();
let game = new Game(saved);
const sfx = new Sfx();
const factory = new ItemFactory(touch ? 256 : 512, touch ? 1024 : 2048);
let here = SHOP[game.s.at];
let store = new Store(here);
enter(here.layout);
const player = new Player();
let shelves = new Displays(factory, game, here.layout, !touch);
let stage: Stage;
const people = makePeople();
people.enter(here.layout);
const cups = new Trophies(), atHome = () => !!here.layout.home;
let mode: Mode = 'title';
let target: Target | null = null;
/** where the piece being looked at came from */
let look: { item: Item; from: 'browse' | 'shelf' | 'phone' | 'guide'; id?: string; slot?: number; scanning?: boolean } | null = null;
let ready = false;

const ui = new UI(game, act);
ui.title(saved ? game.s.day : null, touch);
const remember = (k: string, v?: string) => { try { if (v !== undefined) localStorage.setItem(`grail-hunt-${k}`, v); return localStorage.getItem(`grail-hunt-${k}`); } catch { return null; } };
ui.muted = remember('mute') === '1';
sfx.mute(ui.muted);
player.onStep = () => sfx.play('step');
const save = () => game.save();

// ---------- modes ----------
function setMode(m: Mode) {
  mode = m;
  canvas.style.cursor = '';
  ui.hud(m !== 'title', m === 'look');
  ui.dot(m === 'roam' && !touch);
  ui.mini.el.hidden = m !== 'roam';
  if (m !== 'roam') {
    target = null;
    ui.prompt(null);
    player.keys.clear();
    player.stick = { x: 0, y: 0 };
    ui.stick(false);
    if (document.pointerLockElement) document.exitPointerLock();
  }
  if (m !== 'browse') ui.flip(null, null);
  if (m === 'roam') ui.clear();
  hint();
}
function roam(lock = true) {
  setMode('roam');
  if (lock) grabMouse();
}
let lockFails = 0;
/** first-run advice, shown until something has been opened */
let tip: string | null = null;
function hint() {
  const lost = !touch && !player.locked && lockFails <= 2;
  ui.hint(mode !== 'roam' ? null : lost ? 'Click to look around' : tip);
}
function grabMouse(asked = false) {
  if (touch || document.pointerLockElement || (lockFails > 2 && !asked)) return;
  try {
    const p = canvas.requestPointerLock() as unknown as Promise<void> | undefined;
    p?.catch?.(() => { lockFails++; });
  } catch { lockFails++; }
}
document.addEventListener('pointerlockchange', () => {
  // the browser may hand over the mouse late, after a dialog has opened that needs it
  if (document.pointerLockElement && mode !== 'roam') return document.exitPointerLock();
  player.locked = document.pointerLockElement === canvas;
  if (player.locked) lockFails = 0;
  hint();
});

const signOf = (id: string) => here.layout.racks.find((r) => r.id === id)?.sign ?? here.layout.bins.find((b) => b.id === id)?.sign ?? '';
const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
function drawFlip() {
  const it = shelves.focused;
  ui.hud(true);
  const pile = shelves.pile;
  if (pile) {
    const s = pile.spots[shelves.browse!.focus], live = pile.spots.filter((x) => x.state !== 'gone').length;
    const E = touch ? 'Tap' : 'Click or press E';
    ui.dig(signOf(shelves.browse!.h.c.id), pile.seen - (pile.spots.length - live), live, s?.state === 'hidden' ? (s.done ? 'Something moved. Pull again.' : `${E} to pull a loose edge`) : `${E} on the tag to inspect it`);
    return;
  }
  ui.flip(it, it && shelves.place);
}
function flip(dir: number) {
  if (mode !== 'browse') return;
  if (!shelves.flip(dir)) return void sfx.play('back'); // end of the rail
  sfx.play('slide');
  drawFlip();
}
/** Work on one spot in the bin: tug at the heap, or pick up what came loose. */
function dig(i = shelves.browse!.focus) {
  const b = shelves.browse, pile = shelves.pile;
  if (mode !== 'browse' || !b || !pile || !pile.spots[i] || pile.spots[i].state === 'gone') return;
  b.focus = pile.focus = i;
  const st = pile.spots[i].state;
  if (st === 'hidden') {
    const out = pile.pull(i, b.side), it = b.h.slots[i].item;
    sfx.play(out ? 'tag' : 'grab');
    if (out && it) { game.s.loose.push(it.uid); save(); }
    drawFlip();
  } else if (shelves.focused && !pile.rising(i)) openLook(shelves.focused, 'browse', b.h.c.id, i);
}
const at3 = new THREE.Vector3();
function markers() {
  const pile = mode === 'browse' ? shelves.pile : undefined;
  if (!pile) return ui.marks(null);
  ui.marks(pile.spots.flatMap((s, i) => {
    if (s.state === 'gone') return [];
    pile.marker(i, at3, shelves.browse!.side).project(camera);
    const it = s.item;
    return [{ i, x: ((at3.x + 1) / 2) * W, y: ((1 - at3.y) / 2) * H, kind: s.state === 'hidden' ? 'pull' : s.state === 'up' ? 'up' : 'old', on: i === shelves.browse!.focus, color: it && s.state === 'aside' && game.s.read.includes(it.uid) ? RARITY[rarityOf(DESIGN[it.design])].color : undefined, text: s.state === 'hidden' ? '●'.repeat(s.done) + '○'.repeat(s.pulls - s.done) : s.state === 'up' ? 'Inspect' : it ? brandName(it) : '' }];
  }));
}
function nearestMark(x: number, y: number) {
  const pile = shelves.pile;
  let best = -1, bd = Math.max(70, Math.min(W, H) * 0.16);
  pile?.spots.forEach((s, i) => {
    if (s.state === 'gone') return;
    pile.marker(i, at3, shelves.browse!.side).project(camera);
    const d = Math.hypot(((at3.x + 1) / 2) * W - x, ((1 - at3.y) / 2) * H - y) - (s.state === 'up' ? 25 : 0);
    if (d < bd) { bd = d; best = i; }
  });
  return best;
}
/** At home the rails follow the closet: rehang whatever changed. */
function rehang() {
  if (!atHome()) return;
  game.hang();
  for (const h of shelves.holders.values()) h.slots.forEach((_, i) => shelves.set(h.c.id, i, game.shelf(h.c.id)[i] ?? null));
  cups.set(game.s.goals.length);
  shelves.dirty = true;
}
function closeBrowse() {
  shelves.close();
  sfx.play('back');
  roam();
}

function openLook(item: Item, from: NonNullable<typeof look>['from'], id?: string, slot?: number) {
  look = { item, from, id, slot };
  // it flies up from its place on the rack, shelf or heap, and leaves a gap behind
  let start: From | undefined;
  if (id !== undefined && slot !== undefined) {
    const side = shelves.browse?.side ?? 1, tall = shelves.outline(id, slot, at3), d = camera.position.distanceTo(at3), pile = shelves.piles.has(id);
    at3.project(camera);
    start = { x: ((at3.x + 1) / 2) * W, y: ((1 - at3.y) / 2) * H, h: ((tall / d) * H) / (2 * Math.tan((camera.fov * Math.PI) / 360)), flat: pile, yaw: from === 'browse' ? 0 : 0.5 * side };
    if (reduced) start = undefined;
  }
  shelves.dropHi();
  if (id !== undefined && slot !== undefined) shelves.hold(id, slot, true);
  setMode('look');
  stage.open(item, from === 'phone' || from === 'guide' || atHome() ? undefined : { now: game.price(item), was: item.price }, renderer, scene, camera, start);
  sfx.play('open');
  // the label says what it is; what it is worth takes a price check
  if (from !== 'guide' && !game.s.found.includes(item.design)) { game.s.found.push(item.design); save(); }
  drawCard();
}
const paidFor = (it: Item) => game.s.closet.find((o) => o.item.uid === it.uid)?.paid ?? game.s.listings.find((l) => l.item.uid === it.uid)?.paid ?? 0;
function drawCard(fresh = false) {
  if (!look) return;
  if (look.from === 'guide') return ui.card(look.item, { read: false, guide: true });
  const own = look.from === 'phone' || atHome();
  ui.card(look.item, { read: own || game.s.read.includes(look.item.uid), own: own ? paidFor(look.item) : undefined, fresh, bin: look.from === 'browse' && !!shelves.pile });
}
function closeLook() {
  const l = look;
  look = null;
  if (l?.id !== undefined && l.slot !== undefined) shelves.hold(l.id, l.slot, false);
  if (l?.from === 'browse' && l.slot !== undefined) shelves.pile?.aside(l.slot);
  stage.close();
  ui.calm();
  ui.clear();
  if (l?.from === 'phone') openPhone();
  else if (l?.from === 'guide') { setMode('modal'); ui.guide(); }
  else if (l?.from === 'browse' && shelves.refocus()) {
    shelves.advance();
    setMode('browse');
    drawFlip();
  } else if (l?.from === 'browse') closeBrowse();
  else roam();
}

function readLabel() {
  if (look?.scanning) return stage.hurry();
  if (!look || look.from === 'phone' || look.from === 'guide' || atHome() || game.s.read.includes(look.item.uid)) return;
  const l = look, r = rarityOf(DESIGN[l.item.design]);
  l.scanning = true;
  ui.scan(l.item);
  sfx.scan(reduced ? 0.2 : RARITY[r].seconds, r);
  stage.scan(reduced ? 0.2 : RARITY[r].seconds, { common: 0.8, rare: 0.7, epic: 0.5, legendary: 0.28, grail: 0.08 }[r], () => {
    if (look !== l) return;
    l.scanning = false;
    game.s.read.push(l.item.uid);
    ui.scan(null);
    sfx.play(r === 'grail' || r === 'legendary' ? 'grail' : r === 'epic' ? 'hype' : 'tag');
    drawCard(true);
    save();
  });
}
function grabItem() {
  const id = look ? look.id : shelves.browse?.h.c.id, slot = look ? look.slot : shelves.browse?.focus;
  if (atHome() || id === undefined || slot === undefined || look?.scanning || (!look && !shelves.focused)) return;
  if (game.full) { sfx.play('no'); ui.toast('Your bag is full. Pay for something or put it back.', 'bad'); return; }
  const it = game.take(id, slot);
  if (!it) return;
  shelves.set(id, slot, null);
  sfx.play('grab');
  save();
  if (look) closeLook();
  else if (shelves.refocus()) drawFlip();
  else closeBrowse();
  ui.toast(`In your bag, ${usd(game.price(it))}`);
}

function openPhone() {
  setMode('phone');
  if (shelves.browse) shelves.close();
  ui.phone();
  ui.afterRender();
}
function announce(events: MarketEvent[]) {
  for (const e of events) {
    if (e.kind === 'sold') {
      sfx.play('cash');
      ui.toast(`Sold! ${brandName(e.listing.item)} ${DESIGN[e.listing.item.design].name} for ${usd(e.amount)}`, 'good');
    } else {
      sfx.play('buzz');
      ui.toast(`@${e.offer.buyer} offered ${usd(e.offer.amount)} for your ${DESIGN[e.listing.item.design].name}`);
    }
  }
  if (events.length) {
    save();
    if (mode !== 'title') ui.hud(true, mode === 'look');
    if (mode === 'phone' && !(document.activeElement instanceof HTMLInputElement)) { ui.phone(); ui.afterRender(); }
    if (mode === 'modal' && ui.modal) ui.checkout(ui.modal === 'checkout');
  }
}
/** Swap the building, the stock and everyone in it for another store. */
async function arrive() {
  ready = false;
  here = SHOP[game.s.at];
  ui.ride(here);
  await new Promise((f) => setTimeout(f, 40)); // let the curtain drop first
  shelves.dispose();
  store.dispose(scene);
  factory.forgetHigh();
  store = new Store(here);
  enter(here.layout);
  shelves = new Displays(factory, game, here.layout, !touch);
  try {
    await store.load(BASE, renderer, scene, saleColor(game.s.day), () => ui.progress(0.2));
  } catch (e) { return ui.broken(String((e as Error).message ?? e)); }
  stage.relight(store.env);
  scene.add(shelves.group);
  game.hang();
  await shelves.build((d, t) => ui.progress(0.25 + (d / t) * 0.75));
  people.enter(here.layout);
  player.reset();
  ui.mini.set(here);
  cups.group.removeFromParent();
  if (atHome()) { tip = null; cups.set(game.s.goals.length); scene.add(cups.group); }
  glide = 0;
  last = performance.now();
  ready = true;
  sfx.play('door');
  save();
  roam();
}
function restock() {
  factory.forgetHigh();
  for (const h of shelves.holders.values()) {
    if (h.c.kind === 'bin') shelves.refill(h.c.id);
    else h.slots.forEach((_, i) => shelves.set(h.c.id, i, game.shelf(h.c.id)[i] ?? null));
  }
  store.setSale(saleColor(game.s.day));
}
const whereabouts = () => ({ x: player.pos.x, z: player.pos.z, yaw: player.yaw });

function use() {
  if (mode !== 'roam' || !target) return;
  const t = target;
  if (t.kind === 'rack' || t.kind === 'bin') {
    if (!shelves.open(t.id, player.pos)) return void sfx.play('no');
    tip = null;
    sfx.play('open');
    setMode('browse');
    drawFlip();
  } else if (t.kind === 'item') {
    const it = game.shelf(t.id)[t.slot!];
    if (it) openLook(it, 'shelf', t.id, t.slot);
  } else if (t.kind === 'counter' && atHome()) {
    sfx.play('tap');
    ui.tab = 'closet';
    openPhone();
  } else if (t.kind === 'counter') {
    setMode('modal');
    ui.checkout();
    sfx.play('tap');
  } else {
    setMode('modal');
    ui.leave();
  }
}

// ---------- every button in the interface ----------
function act(name: string, d: DOMStringMap) {
  const L = () => game.s.listings.find((l) => l.item.uid === d.id);
  const O = () => L()?.offers.find((o) => o.id === d.offer);
  switch (name) {
    case 'start':
    case 'fresh':
      if (!ready || (name === 'fresh' && !ui.confirmFresh())) return;
      sfx.start();
      sfx.play('door');
      if (name === 'fresh') newGame();
      player.reset();
      roam();
      if (!game.s.read.length && !game.s.stats.bought) tip = touch ? 'Walk up to a blue bin or a rack and tap it' : 'Walk up to a blue bin or a rack and press E';
      hint();
      break;
    case 'reload': location.reload(); break;
    case 'wipe': Game.forget(); location.reload(); break;
    case 'use': use(); break;
    case 'prev': flip(-1); break;
    case 'next': flip(1); break;
    case 'look': { if (shelves.pile) { dig(); break; } const b = shelves.browse; if (mode === 'browse' && b && shelves.focused) openLook(shelves.focused, 'browse', b.h.c.id, b.focus); break; }
    case 'grab': grabItem(); break;
    case 'back': closeBrowse(); break;
    case 'unlook': closeLook(); sfx.play('back'); break;
    case 'read': readLabel(); break;
    case 'bag': if (mode === 'roam' || mode === 'browse') { if (shelves.browse) shelves.close(); setMode('modal'); bagView(); } break;
    case 'map': if (mode === 'roam' || mode === 'browse' || (mode === 'modal' && ready)) { if (shelves.browse) shelves.close(); setMode('modal'); sfx.play('tap'); ui.map(whereabouts(), d.view as 'town' | 'plan' | undefined); } break;
    case 'pin': sfx.play('tap'); ui.map(whereabouts(), 'town', d.id); break;
    case 'ride': {
      const back = game.s.bag.map((b) => b.item);
      if (!game.travel(d.id!)) { sfx.play('no'); break; }
      sfx.play('cash');
      if (back.length) ui.toast(`${back.length} unpaid ${back.length > 1 ? 'pieces' : 'piece'} went back on the rack.`);
      void arrive();
      break;
    }
    case 'guide': if (mode === 'roam' || mode === 'browse') { if (shelves.browse) shelves.close(); setMode('modal'); sfx.play('tap'); ui.guide(); } break;
    case 'peek': case 'tint': {
      const x = name === 'peek' ? DESIGN[d.id!] : look && DESIGN[look.item.design];
      if (!x || (name === 'tint' && look?.from !== 'guide')) break;
      const color = name === 'tint' ? +d.v! : 0;
      openLook({ uid: `g:${x.id}:${color}`, design: x.id, brand: x.brands[0], color, size: 'M', cond: 'Excellent', made: BRANDS[x.brands[0]].made[0], seed: 7, price: 1, tag: 'white' }, 'guide');
      break;
    }
    case 'grar': sfx.play('tap'); ui.filter('rarity', d.v!); break;
    case 'gkind': sfx.play('tap'); ui.filter('kind', d.v!); break;
    case 'phone': if (mode === 'phone') roam(); else if (mode === 'roam' || mode === 'browse') { sfx.play('tap'); openPhone(); } break;
    case 'closephone': roam(); break;
    case 'tab': sfx.play('tap'); ui.setTab(d.tab as never); break;
    case 'sellform': sfx.play('tap'); ui.startListing(d.id!); break;
    case 'cancelsell': ui.startListing(null); break;
    case 'post': {
      const p = ui.posting;
      if (!game.list(p.uid, p.price)) { sfx.play('no'); ui.toast('Set a price of at least $1.', 'bad'); break; }
      sfx.play('tag');
      ui.toast('Listed. Buyers can see it now.', 'good');
      ui.setTab('listings');
      save();
      break;
    }
    case 'edit': sfx.play('tap'); ui.startListing(d.id!); break;
    case 'reprice': {
      const p = ui.posting;
      if (p.price < 1) { sfx.play('no'); ui.toast('Set a price of at least $1.', 'bad'); break; }
      game.reprice(p.uid, p.price);
      sfx.play('tag');
      ui.setTab('listings');
      save();
      break;
    }
    case 'unlist': game.unlist(d.id!); sfx.play('back'); ui.setTab('closet'); save(); break;
    case 'keep': case 'letgo': {
      const it = game.s.closet.find((o) => o.item.uid === d.id)?.item, on = name === 'keep';
      if (!it) break;
      const done = game.keep(d.id!, on);
      if (!done) { sfx.play('no'); ui.toast('No room at home for another one of those. Let something go first.', 'bad'); break; }
      sfx.play(done.length ? 'grail' : on ? 'tag' : 'back');
      if (!done.length) ui.toast(on ? 'Kept. It hangs in your closet at home.' : 'Back with the things to sell.', on ? 'good' : '');
      for (const g of done) ui.toast(`Collection finished: ${g.name}. A magazine paid ${usd(g.pays)} to photograph it.`, 'good');
      save();
      if (look && atHome() && look.id !== undefined) { closeLook(); shelves.close(); roam(); rehang(); }
      else if (look) { closeLook(); rehang(); }
      else { ui.hud(true); ui.phone(); rehang(); }
      break;
    }
    case 'gshow': sfx.play('tap'); ui.filter('show', d.v!); break;
    case 'gby': sfx.play('tap'); ui.filter('by', ''); break;
    case 'own': { const it = [...game.s.closet, ...game.s.listings].find((o) => o.item.uid === d.id)?.item; if (it) openLook(it, 'phone'); break; }
    case 'accept': { const l = L(), o = O(); if (l && o) { const got = game.accept(l, o); sfx.play('cash'); ui.toast(`Sold for ${usd(o.amount)}. ${usd(got)} after fees.`, 'good'); done(); } break; }
    case 'decline': { const l = L(), o = O(); if (l && o) { game.decline(l, o); sfx.play('tap'); done(); } break; }
    case 'counter': ui.counter(d.offer!); break;
    case 'uncounter': ui.counter(null); break;
    case 'sendcounter': {
      const l = L(), o = O();
      if (!l || !o) { ui.toast('Too late, that one is gone.', 'bad'); ui.counter(null); break; }
      const ask = ui.counterValue;
      if (ask <= o.amount) { sfx.play('no'); ui.toast('That is not more than they offered.', 'bad'); break; }
      const res = game.counter(l, o, ask);
      sfx.play(res.ok ? 'cash' : 'buzz');
      ui.toast(`@${o.buyer}: ${res.msg}`, res.ok ? 'good' : '');
      ui.counter(null);
      done();
      break;
    }
    case 'mute': ui.muted = !ui.muted; sfx.mute(ui.muted); remember('mute', ui.muted ? '1' : ''); ui.phone(); break;
    case 'reset': if (ui.askReset()) { newGame(); player.reset(); roam(); } break;
    case 'unbag': putBack(d.id!); ui.checkout(ui.modal === 'checkout'); break;
    case 'pay': {
      const n = game.s.bag.length, total = game.total;
      if (!game.checkout()) { sfx.play('no'); break; }
      sfx.play('cash');
      save();
      roam();
      ui.toast(`Paid ${usd(total)} for ${n} ${n > 1 ? 'pieces' : 'piece'}. Sell or keep ${n > 1 ? 'them' : 'it'} on your phone.`, 'good');
      break;
    }
    case 'upgrade': if (game.upgradeBag()) { sfx.play('cash'); save(); ui.hud(true); ui.checkout(); ui.toast(`You can carry ${game.s.capacity} pieces now.`, 'good'); } break;
    case 'closemodal': roam(); break;
    case 'sleep': {
      const r = game.endDay();
      restock();
      save();
      player.reset();
      ui.hud(true);
      ui.morning(r);
      sfx.play(r.events.some((e) => e.kind === 'sold') ? 'cash' : 'door');
      break;
    }
    case 'morning': sfx.play('door'); roam(); break;
  }
  function done() { save(); ui.hud(true); ui.phone(); }
}
function bagView() {
  // you can look through the bag anywhere, but only the register takes money
  ui.checkout(false);
}
function putBack(uid: string) {
  const b = game.putBack(uid);
  if (!b) return;
  shelves.set(b.from, b.slot, b.item);
  sfx.play('back');
  save();
  ui.hud(true);
}
function newGame() {
  game = new Game(Game.fresh());
  ui.bind(game);
  ui.thumbs.clear();
  ui.tab = 'closet';
  shelves.close();
  save();
  if (here.id !== game.s.at) return void arrive();
  shelves.rebind(game);
  restock();
}

// ---------- input ----------
addEventListener('keydown', (e) => {
  if (e.target instanceof HTMLInputElement) { if (e.key === 'Escape') (e.target as HTMLElement).blur(); return; }
  if (e.repeat && !['ArrowLeft', 'ArrowRight', 'KeyA', 'KeyD'].includes(e.code)) return;
  const k = e.code;
  if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Space', 'Tab'].includes(k) && mode !== 'title' && mode !== 'modal') e.preventDefault();
  const quit = k === 'Escape' || k === 'KeyQ' || k === 'Backspace';
  if (mode === 'roam') {
    if (k === 'KeyE' || k === 'Enter' || k === 'Space') use();
    else if (k === 'KeyP' || k === 'Tab') act('phone', {});
    else if (k === 'KeyB') act('bag', {});
    else if (k === 'KeyG') act('guide', {});
    else if (k === 'KeyM') act('map', {});
    else player.keys.add(k);
  } else if (mode === 'browse') {
    if (k === 'KeyA' || k === 'ArrowLeft') flip(-1);
    else if (k === 'KeyD' || k === 'ArrowRight') flip(1);
    else if (k === 'KeyE' || k === 'Enter' || k === 'Space') act('look', {});
    else if (k === 'KeyF') grabItem();
    else if (shelves.pile && ['KeyW', 'ArrowUp', 'KeyS', 'ArrowDown'].includes(k)) { if (shelves.row(k === 'KeyS' || k === 'ArrowDown' ? 1 : -1)) { sfx.play('slide'); drawFlip(); } }
    else if (quit || k === 'KeyS' || k === 'ArrowDown') closeBrowse();
    else if (k === 'KeyB') act('bag', {});
    else if (k === 'KeyG') act('guide', {});
    else if (k === 'KeyM') act('map', {});
    else if (k === 'KeyP' || k === 'Tab') act('phone', {});
  } else if (mode === 'look') {
    if (quit) act('unlook', {});
    else if (k === 'KeyR' || (k === 'KeyE' && look?.from !== 'phone')) readLabel();
    else if (k === 'KeyF' && look?.from !== 'phone') grabItem();
    else if (k === 'Space') stage.turn();
    else if (k === 'ArrowLeft' || k === 'KeyA') { stage.drag(-26, 0); stage.release(); }
    else if (k === 'ArrowRight' || k === 'KeyD') { stage.drag(26, 0); stage.release(); }
  } else if (mode === 'phone' && (quit || k === 'KeyP' || k === 'Tab')) roam();
  else if (mode === 'modal' && (k === 'Enter' || k === 'Space')) { e.preventDefault(); document.querySelector<HTMLButtonElement>('#slot .receipt .go:not(:disabled)')?.click(); }
  else if (mode === 'modal' && (quit || (k === 'KeyG' && document.querySelector('#guide')) || (k === 'KeyM' && document.querySelector('#map'))) && document.querySelector('[data-act=closemodal]')) roam();
});
addEventListener('keyup', (e) => player.keys.delete(e.code));
addEventListener('blur', () => player.keys.clear());

interface Finger { x: number; y: number; x0: number; y0: number; t: number; stick: boolean; moved: number }
const fingers = new Map<number, Finger>();
canvas.addEventListener('pointerdown', (e) => {
  sfx.start();
  const isTouch = e.pointerType !== 'mouse';
  if (mode === 'roam' && !isTouch) {
    if (player.locked) return use();
    grabMouse(true);
  }
  if (mode === 'phone') return roam();
  // with a mouse the pull happens on the press, not when the button comes back up
  if (mode === 'browse' && shelves.pile && !isTouch) {
    const i = nearestMark(e.clientX, e.clientY);
    if (i >= 0) dig(i);
    return;
  }
  if (mode === 'look' && look?.scanning) stage.hurry();
  try { canvas.setPointerCapture(e.pointerId); } catch { /* the pointer may already be gone */ }
  fingers.set(e.pointerId, { x: e.clientX, y: e.clientY, x0: e.clientX, y0: e.clientY, t: e.timeStamp, stick: isTouch && mode === 'roam' && e.clientX < innerWidth * 0.42 && ![...fingers.values()].some((f) => f.stick), moved: 0 });
});
canvas.addEventListener('pointermove', (e) => {
  if (player.locked && mode === 'roam') return player.look(e.movementX, e.movementY);
  if (mode === 'browse' && shelves.pile && e.pointerType === 'mouse') {
    const i = nearestMark(e.clientX, e.clientY);
    canvas.style.cursor = i >= 0 ? 'pointer' : '';
    if (i >= 0 && i !== shelves.browse!.focus) { shelves.browse!.focus = shelves.pile.focus = i; drawFlip(); }
    return;
  }
  const f = fingers.get(e.pointerId);
  if (!f) return;
  const dx = e.clientX - f.x, dy = e.clientY - f.y;
  f.x = e.clientX;
  f.y = e.clientY;
  f.moved += Math.abs(dx) + Math.abs(dy);
  if (mode === 'roam' && f.stick) {
    const x = (f.x - f.x0) / 48, y = (f.y - f.y0) / 48, l = Math.max(1, Math.hypot(x, y));
    player.stick = { x: x / l, y: y / l };
  } else if (mode === 'roam') player.look(dx, dy, e.pointerType === 'mouse' ? 0.0038 : 0.0062);
  else if (mode === 'look') {
    const two = [...fingers.values()];
    if (two.length === 2) {
      const span = Math.hypot(two[0].x - two[1].x, two[0].y - two[1].y);
      if (pinch) stage.wheel((pinch - span) * 6);
      pinch = span;
    } else stage.drag(dx, dy);
  }
});
let pinch = 0;
const lift = (e: PointerEvent) => {
  pinch = 0;
  const f = fingers.get(e.pointerId);
  if (!f) return;
  fingers.delete(e.pointerId);
  if (f.stick) {
    // the walking thumb coming up is never a tap on whatever opened meanwhile
    player.stick = { x: 0, y: 0 };
    if (mode !== 'roam') return;
  }
  if (mode === 'look') stage.release();
  const tap = f.moved < 12 && e.timeStamp - f.t < 350;
  if (mode === 'browse' && shelves.pile) {
    const i = f.moved < 24 ? nearestMark(f.x, f.y) : -1;
    if (i >= 0) dig(i);
  } else if (mode === 'browse') {
    const dx = f.x - f.x0;
    if (Math.abs(dx) > 40) flip(dx < 0 ? 1 : -1);
    else if (tap) { const k = f.x / innerWidth; if (k < 0.3) flip(-1); else if (k > 0.7) flip(1); else act('look', {}); }
  } else if (mode === 'roam' && tap && (e.pointerType !== 'mouse' || lockFails > 2)) use();
};
canvas.addEventListener('pointerup', lift);
// the store handles touches itself; no follow-up click should reach the interface
canvas.addEventListener('touchend', (e) => e.preventDefault(), { passive: false });
canvas.addEventListener('pointercancel', lift);
let wheelAt = 0;
addEventListener('wheel', (e) => {
  if (mode === 'look' && e.target === canvas) stage.wheel(e.deltaY);
  if (mode !== 'browse' || performance.now() - wheelAt < 110 || Math.abs(e.deltaY) + Math.abs(e.deltaX) < 4) return;
  wheelAt = performance.now();
  flip(Math.abs(e.deltaX) > Math.abs(e.deltaY) ? Math.sign(e.deltaX) : Math.sign(e.deltaY));
}, { passive: true });
canvas.addEventListener('contextmenu', (e) => e.preventDefault());

// ---------- frame ----------
const ray = new THREE.Ray(), hitAt = new THREE.Vector3();
function aim() {
  ray.origin.copy(camera.position);
  camera.getWorldDirection(ray.direction);
  let best: Target | null = null, bd = 2.7;
  for (const t of shelves.targets) {
    const inside = t.box.containsPoint(ray.origin);
    const p = inside ? null : ray.intersectBox(t.box, hitAt);
    const d = inside ? 0.4 : p ? p.distanceTo(ray.origin) : 99;
    // small things on a shelf win over whatever they sit in
    if (d < bd - (t.kind === 'item' ? 0 : 0.05)) { bd = d; best = t; }
  }
  if (best === target) return;
  target = best;
  if (!best) return ui.prompt(null);
  const left = best.kind === 'rack' || best.kind === 'bin' ? game.shelf(best.id).filter(Boolean).length : 1;
  const n = game.s.bag.length, held = best.kind === 'item' ? game.shelf(best.id)[best.slot!] : null;
  const own = atHome(), loose = own ? game.s.closet.filter((o) => !o.keep).length : 0;
  ui.prompt({
    rack: own && !left ? 'Empty rail. Keep something to fill it' : left ? `Flip through ${own ? 'your ' : ''}${signOf(best.id).toLowerCase().replace(/^everything else$/, 'other things')}` : 'Picked clean',
    bin: left ? `Dig through the ${signOf(best.id).toLowerCase()}` : 'Picked clean',
    item: held ? `${brandName(held)} ${DESIGN[held.design].name}${own ? '' : `, ${usd(game.price(held))}`}` : 'Take a look',
    counter: own ? (loose ? `Sort ${loose} ${loose > 1 ? 'pieces' : 'piece'}: sell or keep` : 'Open your laptop') : n ? `Check out ${n} ${n > 1 ? 'pieces' : 'piece'}` : 'Talk to the cashier',
    door: own ? 'Go out or sleep' : 'Leave',
  }[best.kind]);
}

const sharpest = Math.min(devicePixelRatio, touch ? 1.75 : 2), floor = Math.min(sharpest, 0.9);
let ratio = sharpest, calm = 0;
let W = 0, H = 0;
function resize() {
  W = innerWidth;
  H = innerHeight;
  renderer.setPixelRatio(ratio);
  renderer.setSize(W, H, false);
  camera.aspect = W / H;
  camera.fov = W < H ? 78 : 66;
  camera.updateProjectionMatrix();
}
addEventListener('resize', resize);
resize();

const camTo = { pos: new THREE.Vector3(), q: new THREE.Quaternion() };
const helper = new THREE.PerspectiveCamera();
let glide = 0, last = performance.now(), slow = 0, frames = 0, clock = 0, nextTick = 25;
function frame(now: number) {
  requestAnimationFrame(frame);
  if (!ready) return;
  const real = (now - last) / 1000;
  last = now;
  const dt = Math.min(0.05, real);
  clock += dt;
  // drop the resolution a notch if the machine is struggling
  if (real < 0.5 && !document.hidden) {
    slow += real;
    if (++frames === 90) {
      // a steady 30 is fine (phones in low power mode cap there); below that, trade sharpness for speed
      const t = slow / 90;
      if (t > 0.04 && ratio > floor) { ratio = Math.max(floor, ratio * 0.82); calm = 0; resize(); }
      else if (t < 0.021 && ratio < sharpest && ++calm > 4) { ratio = Math.min(sharpest, ratio * 1.15); calm = 0; resize(); }
      slow = frames = 0;
    }
  }
  if (mode !== 'title' && (nextTick -= dt) <= 0) {
    nextTick = 18 + Math.random() * 16;
    announce(game.tick(1));
  }

  if (mode === 'roam') {
    player.others = atHome() ? [] : people.all.filter((p) => p.group.visible).map((p) => p.group.position);
    player.update(dt);
    if (touch) ui.stick(true, player.stick.x, player.stick.y);
  }
  // while a piece is in your hands the rack must not grab the model back
  if (mode !== 'look') shelves.update(dt);
  if (atHome()) for (const p of people.all) p.group.visible = false;
  else people.cashier.group.visible = true;
  if (!atHome()) people.cashier.update(dt, player.pos, false);
  if (!atHome()) for (const p of people.shoppers) {
    p.update(dt, player.pos, true);
    p.giveWay(camera.position, mode === 'browse');
  }

  if (mode === 'title') {
    const a = clock * 0.05;
    const back = Math.min(5.2, here.layout.room.d / 2 - 1.4);
    camera.position.set(2.2 + Math.sin(a) * 2.4, 1.95, back + Math.cos(a) * 0.9);
    camera.lookAt(-1.6 + Math.sin(a * 0.7) * 2, 1.2, -4);
  } else if (mode === 'browse' && shelves.browse) {
    const p = shelves.cameraPose(camera.aspect, camera.fov);
    helper.position.copy(p.pos);
    helper.lookAt(p.look);
    camTo.pos.copy(p.pos);
    camTo.q.copy(helper.quaternion);
    const k = 1 - Math.exp(-7 * dt);
    camera.position.lerp(camTo.pos, k);
    camera.quaternion.slerp(camTo.q, k);
    glide = 1;
  } else if (mode === 'roam') {
    player.pose(helper);
    if (glide > 0.01) {
      glide *= Math.exp(-9 * dt);
      camera.position.lerp(helper.position, 1 - glide);
      camera.quaternion.slerp(helper.quaternion, 1 - glide);
    } else {
      camera.position.copy(helper.position);
      camera.quaternion.copy(helper.quaternion);
    }
    aim();
    ui.mini.draw(player.pos, player.yaw, people.shoppers.filter((p) => p.group.visible).map((p) => p.group.position));
  }
  camera.updateMatrixWorld();
  if (mode === 'browse') shelves.prepare((it, price) => stage.paint(it, price, renderer));
  markers();
  ui.pump();
  if (shelves.dirty) {
    renderer.shadowMap.needsUpdate = true;
    shelves.dirty = false;
  }
  if (mode === 'look' && look) {
    const card = document.querySelector<HTMLElement>('#card');
    const r = card?.getBoundingClientRect();
    const sheet = !!r && r.width > W * 0.8;
    stage.render(dt, renderer, W, H, r && !sheet ? W - r.left : 0, r && sheet ? H - r.top : 0, W < 760 ? 58 : 0);
  } else renderer.render(scene, camera);
}
requestAnimationFrame(frame);

// ---------- boot ----------
(async () => {
  const steps = ItemFactory.steps + 4;
  let n = 0;
  const tick = () => ui.progress((++n / steps) * 0.6);
  await loadFonts();
  tick();
  await Promise.all([factory.load(BASE, tick), store.load(BASE, renderer, scene, saleColor(game.s.day), tick)]);
  scene.environmentIntensity = 0.8;
  scene.add(new THREE.HemisphereLight('#f0f4ff', '#cfc6ba', 1.1));
  stage = new Stage(factory, store.env);
  ui.thumb = (i) => stage.thumb(i, renderer);
  scene.add(shelves.group, ...people.all.map((p) => p.group));
  ui.mini.set(here);
  game.hang();
  if (atHome()) { cups.set(game.s.goals.length); scene.add(cups.group); }
  await shelves.build((d, t) => ui.progress(0.6 + (d / t) * 0.4));
  // draw one of everything now so the first close-up does not stutter
  const sample = Object.values(game.s.stock).flat().find(Boolean);
  if (sample) stage.prime(sample, renderer);
  camera.position.set(0, EYE, 5);
  ready = true;
  last = performance.now();
  ui.progress(1);
  ui.ready();
  document.title = 'Grail Hunt';
  if (import.meta.env.DEV) Object.assign(window, { G: { get game() { return game; }, get ready() { return ready; }, get here() { return here; }, get mode() { return mode; }, player, get shelves() { return shelves; }, act, camera, renderer, factory, get look() { return look; }, get stage() { return stage; }, name: (i: Item) => `${brandName(i)} ${DESIGN[i.design].name}`, catalog: Object.keys(DESIGN).length, announce } });
})().catch((e) => {
  console.error(e);
  ui.broken(String((e as Error).message ?? e));
});
