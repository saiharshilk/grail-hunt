import * as THREE from 'three';
import { loadFonts } from './art/fonts';
import { ItemFactory } from './art/items';
import { DESIGN } from './data/catalog';
import LAYOUT from './data/layout.json';
import type { Item } from './data/item';
import { brandName, type MarketEvent } from './sim/market';
import { Game } from './sim/state';
import { saleColor } from './sim/stock';
import { Sfx } from './ui/sfx';
import './ui/styles.css';
import { UI, usd } from './ui/ui';
import { Displays, type Target } from './world/displays';
import { makePeople } from './world/people';
import { EYE, Player } from './world/player';
import { Stage } from './world/stage';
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
const store = new Store();
const player = new Player();
const shelves = new Displays(factory, game);
let stage: Stage;
const people = makePeople();
let mode: Mode = 'title';
let target: Target | null = null;
/** where the piece being looked at came from */
let look: { item: Item; from: 'browse' | 'shelf' | 'phone'; id?: string; slot?: number; comps: boolean } | null = null;
let ready = false;
let atCounter = false;

const ui = new UI(game, act);
ui.title(saved ? game.s.day : null, touch);
player.onStep = () => sfx.play('step');
const save = () => game.save();

// ---------- modes ----------
function setMode(m: Mode) {
  mode = m;
  ui.hud(m !== 'title');
  ui.dot(m === 'roam' && !touch);
  if (m !== 'roam') {
    target = null;
    ui.prompt(null);
    player.keys.clear();
    player.stick = { x: 0, y: 0 };
    ui.stick(false);
    if (document.pointerLockElement) document.exitPointerLock();
  }
  if (m !== 'browse') ui.flip(null, '', null, false);
  if (m === 'roam') ui.clear();
}
function roam(lock = true) {
  setMode('roam');
  if (lock) grabMouse();
}
let lockFails = 0;
function grabMouse(asked = false) {
  if (touch || document.pointerLockElement || (lockFails > 2 && !asked)) return;
  try {
    const p = canvas.requestPointerLock() as unknown as Promise<void> | undefined;
    p?.catch?.(() => { lockFails++; });
  } catch { lockFails++; }
}
document.addEventListener('pointerlockchange', () => {
  player.locked = document.pointerLockElement === canvas;
  if (player.locked) lockFails = 0;
  ui.hint(!player.locked && mode === 'roam' ? 'Click to look around' : null);
});

const signOf = (id: string) => LAYOUT.racks.find((r) => r.id === id)?.sign ?? LAYOUT.bins.find((b) => b.id === id)?.sign ?? '';
function drawFlip() {
  const it = shelves.focused;
  ui.hud(true);
  ui.flip(it, signOf(shelves.browse!.h.c.id), it && shelves.place, !!it && game.s.read.includes(it.uid));
}
function flip(dir: number) {
  if (mode !== 'browse' || !shelves.flip(dir)) return;
  sfx.play('slide');
  drawFlip();
}
function closeBrowse() {
  shelves.close();
  sfx.play('back');
  roam();
}

function openLook(item: Item, from: NonNullable<typeof look>['from'], id?: string, slot?: number) {
  look = { item, from, id, slot, comps: false };
  shelves.dropHi();
  setMode('look');
  stage.open(item, from === 'phone' ? undefined : { now: game.price(item), was: item.price }, renderer, scene, camera);
  sfx.play('open');
  drawCard();
}
const paidFor = (it: Item) => game.s.closet.find((o) => o.item.uid === it.uid)?.paid ?? game.s.listings.find((l) => l.item.uid === it.uid)?.paid ?? 0;
function drawCard(fresh = false) {
  if (!look) return;
  const own = look.from === 'phone';
  ui.card(look.item, { read: own || game.s.read.includes(look.item.uid), comps: look.comps, own: own ? paidFor(look.item) : undefined, fresh });
}
function closeLook() {
  const l = look;
  look = null;
  stage.close();
  ui.clear();
  if (l?.from === 'phone') openPhone();
  else if (l?.from === 'browse' && shelves.refocus()) {
    setMode('browse');
    drawFlip();
  } else if (l?.from === 'browse') closeBrowse();
  else roam();
}

function readLabel() {
  if (!look || game.s.read.includes(look.item.uid)) return;
  game.s.read.push(look.item.uid);
  const tier = DESIGN[look.item.design].tier;
  sfx.play(tier === 'grail' ? 'grail' : tier === 'hype' ? 'hype' : 'tag');
  drawCard(true);
  save();
}
function grabItem() {
  const id = look ? look.id : shelves.browse?.h.c.id, slot = look ? look.slot : shelves.browse?.focus;
  if (id === undefined || slot === undefined) return;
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
    if (mode !== 'title') ui.hud(true);
    if (mode === 'phone' && !(document.activeElement instanceof HTMLInputElement)) { ui.phone(); ui.afterRender(); }
  }
}
function restock() {
  factory.forgetHigh();
  for (const h of shelves.holders.values()) h.slots.forEach((_, i) => shelves.set(h.c.id, i, game.s.stock[h.c.id][i]));
  store.setSale(saleColor(game.s.day));
}

function use() {
  if (mode !== 'roam' || !target) return;
  const t = target;
  if (t.kind === 'rack' || t.kind === 'bin') {
    if (!shelves.open(t.id, player.pos)) return void sfx.play('no');
    sfx.play('open');
    setMode('browse');
    drawFlip();
  } else if (t.kind === 'item') {
    const it = game.s.stock[t.id][t.slot!];
    if (it) openLook(it, 'shelf', t.id, t.slot);
  } else if (t.kind === 'counter') {
    setMode('modal');
    atCounter = true;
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
      if (!ready) return;
      sfx.start();
      sfx.play('door');
      if (name === 'fresh') newGame();
      player.reset();
      roam();
      ui.hint(touch ? null : 'Walk up to a rack and press E');
      setTimeout(() => mode === 'roam' && ui.hint(null), 6000);
      break;
    case 'use': use(); break;
    case 'prev': flip(-1); break;
    case 'next': flip(1); break;
    case 'look': { const b = shelves.browse; if (mode === 'browse' && b && shelves.focused) openLook(shelves.focused, 'browse', b.h.c.id, b.focus); break; }
    case 'grab': grabItem(); break;
    case 'back': closeBrowse(); break;
    case 'unlook': closeLook(); sfx.play('back'); break;
    case 'read': readLabel(); break;
    case 'comps': if (look) { look.comps = true; sfx.play('tap'); drawCard(); } break;
    case 'bag': if (mode === 'roam' || mode === 'browse') { if (shelves.browse) shelves.close(); setMode('modal'); bagView(); } break;
    case 'phone': if (mode === 'phone') roam(); else if (mode === 'roam' || mode === 'browse') { sfx.play('tap'); openPhone(); } break;
    case 'closephone': roam(); break;
    case 'tab': sfx.play('tap'); ui.setTab(d.tab as never); break;
    case 'sellform': sfx.play('tap'); ui.startListing(d.id!); ui.afterRender(); break;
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
    case 'unlist': game.unlist(d.id!); ui.setTab('closet'); ui.startListing(d.id!); ui.afterRender(); save(); break;
    case 'own': { const it = [...game.s.closet, ...game.s.listings].find((o) => o.item.uid === d.id)?.item; if (it) openLook(it, 'phone'); break; }
    case 'accept': { const l = L(), o = O(); if (l && o) { const got = game.accept(l, o); sfx.play('cash'); ui.toast(`Sold for ${usd(o.amount)}. ${usd(got)} after fees.`, 'good'); done(); } break; }
    case 'decline': { const l = L(), o = O(); if (l && o) { game.decline(l, o); sfx.play('tap'); done(); } break; }
    case 'counter': ui.counter(d.offer!); break;
    case 'sendcounter': {
      const l = L(), o = O();
      if (!l || !o) break;
      const ask = ui.counterValue;
      if (ask <= o.amount) { sfx.play('no'); ui.toast('That is not more than they offered.', 'bad'); break; }
      const res = game.counter(l, o, ask);
      sfx.play(res.ok ? 'cash' : 'buzz');
      ui.toast(`@${o.buyer}: ${res.msg}`, res.ok ? 'good' : '');
      ui.counter(null);
      done();
      break;
    }
    case 'mute': ui.muted = !ui.muted; sfx.mute(ui.muted); ui.phone(); break;
    case 'reset': if (ui.askReset()) { newGame(); player.reset(); roam(); } break;
    case 'unbag': putBack(d.id!); if (atCounter) ui.checkout(); else bagView(); break;
    case 'pay': {
      const n = game.s.bag.length, total = game.total;
      if (!game.checkout()) { sfx.play('no'); break; }
      sfx.play('cash');
      save();
      roam();
      ui.toast(`Paid ${usd(total)} for ${n} ${n > 1 ? 'pieces' : 'piece'}. List ${n > 1 ? 'them' : 'it'} on your phone.`, 'good');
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
  atCounter = false;
  ui.checkout();
  // you can look through the bag anywhere, but only the register takes money
  const pay = document.querySelector<HTMLButtonElement>('[data-act=pay]');
  if (pay) { pay.disabled = true; pay.textContent = 'Pay at the checkout'; }
  document.querySelector('.offerbag')?.remove();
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
  shelves.rebind(game);
  restock();
  save();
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
    else player.keys.add(k);
  } else if (mode === 'browse') {
    if (k === 'KeyA' || k === 'ArrowLeft') flip(-1);
    else if (k === 'KeyD' || k === 'ArrowRight') flip(1);
    else if (k === 'KeyE' || k === 'Enter' || k === 'Space') act('look', {});
    else if (k === 'KeyF') grabItem();
    else if (quit || k === 'KeyS' || k === 'ArrowDown') closeBrowse();
    else if (k === 'KeyP' || k === 'Tab') act('phone', {});
  } else if (mode === 'look') {
    if (quit) act('unlook', {});
    else if (k === 'KeyR' || (k === 'KeyE' && look?.from !== 'phone')) readLabel();
    else if (k === 'KeyC') act('comps', {});
    else if (k === 'KeyF' && look?.from !== 'phone') grabItem();
    else if (k === 'Space') stage.turn();
    else if (k === 'ArrowLeft' || k === 'KeyA') stage.drag(-26, 0);
    else if (k === 'ArrowRight' || k === 'KeyD') stage.drag(26, 0);
  } else if (mode === 'phone' && (quit || k === 'KeyP' || k === 'Tab')) roam();
  else if (mode === 'modal' && quit && document.querySelector('[data-act=closemodal]')) roam();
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
  try { canvas.setPointerCapture(e.pointerId); } catch { /* the pointer may already be gone */ }
  fingers.set(e.pointerId, { x: e.clientX, y: e.clientY, x0: e.clientX, y0: e.clientY, t: performance.now(), stick: isTouch && mode === 'roam' && e.clientX < innerWidth * 0.42 && ![...fingers.values()].some((f) => f.stick), moved: 0 });
});
canvas.addEventListener('pointermove', (e) => {
  if (player.locked && mode === 'roam') return player.look(e.movementX, e.movementY);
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
  else if (mode === 'look') stage.drag(dx, dy);
});
const lift = (e: PointerEvent) => {
  const f = fingers.get(e.pointerId);
  if (!f) return;
  fingers.delete(e.pointerId);
  if (f.stick) player.stick = { x: 0, y: 0 };
  const tap = f.moved < 12 && performance.now() - f.t < 350;
  if (mode === 'browse') {
    const dx = f.x - f.x0;
    if (Math.abs(dx) > 40) flip(dx < 0 ? 1 : -1);
    else if (tap) { const k = f.x / innerWidth; if (k < 0.3) flip(-1); else if (k > 0.7) flip(1); else act('look', {}); }
  } else if (mode === 'roam' && tap && (e.pointerType !== 'mouse' || lockFails > 2)) use();
};
canvas.addEventListener('pointerup', lift);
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
  const left = best.kind === 'rack' || best.kind === 'bin' ? game.s.stock[best.id].filter(Boolean).length : 1;
  const n = game.s.bag.length;
  ui.prompt({
    rack: left ? `Flip through ${signOf(best.id).toLowerCase()}` : 'Picked clean',
    bin: left ? `Dig in the ${signOf(best.id).toLowerCase()}` : 'Picked clean',
    item: 'Take a look',
    counter: n ? `Check out ${n} ${n > 1 ? 'pieces' : 'piece'}` : 'Talk to the cashier',
    door: 'Call it a day',
  }[best.kind]);
}

let ratio = Math.min(devicePixelRatio, touch ? 1.75 : 2);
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
      if (slow / 90 > 0.026 && ratio > 0.8) { ratio = Math.max(0.75, ratio * 0.8); resize(); }
      slow = frames = 0;
    }
  }
  if (mode !== 'title' && (nextTick -= dt) <= 0) {
    nextTick = 18 + Math.random() * 16;
    announce(game.tick(1));
  }

  if (mode === 'roam') {
    player.update(dt);
    if (touch) ui.stick(true, player.stick.x, player.stick.y);
  }
  // while a piece is in your hands the rack must not grab the model back
  if (mode !== 'look') shelves.update(dt);
  people.cashier.update(dt, player.pos, false);
  for (const p of people.shoppers) p.update(dt, player.pos, true);

  if (mode === 'title') {
    const a = clock * 0.05;
    camera.position.set(2.2 + Math.sin(a) * 2.4, 1.95, 5.2 + Math.cos(a) * 0.9);
    camera.lookAt(-1.6 + Math.sin(a * 0.7) * 2, 1.2, -4);
  } else if (mode === 'browse' && shelves.browse) {
    const p = shelves.cameraPose(camera.aspect);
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
  }
  if (shelves.dirty) {
    renderer.shadowMap.needsUpdate = true;
    shelves.dirty = false;
  }
  if (mode === 'look' && look) {
    const card = document.querySelector<HTMLElement>('#card');
    const r = card?.getBoundingClientRect();
    stage.render(dt, renderer, W, H, r ? (W < H ? H - r.top : r.width > W * 0.8 ? 0 : W - r.left) : 0);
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
  await shelves.build((d, t) => ui.progress(0.6 + (d / t) * 0.4));
  camera.position.set(0, EYE, 5);
  ready = true;
  last = performance.now();
  ui.progress(1);
  ui.ready();
  document.title = 'Grail Hunt';
  if (import.meta.env.DEV) Object.assign(window, { G: { get game() { return game; }, get mode() { return mode; }, player, shelves, act, camera, renderer, factory, get look() { return look; } } });
})().catch((e) => {
  console.error(e);
  ui.toast(`The store failed to open: ${String((e as Error).message ?? e)}`, 'bad');
});
