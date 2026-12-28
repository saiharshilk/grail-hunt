/** One physical thing on a rack. Everything needed to redraw it later is here. */
export interface Item {
  uid: string;
  design: string;
  brand: string;
  color: number;
  size: string;
  cond: Condition;
  flaw?: Flaw;
  made: string;
  seed: number;
  /** thrift store price before today's tag sale */
  price: number;
  tag: TagColor;
  /** from a store that has no tag sales */
  fixed?: boolean;
}
export type Condition = 'Deadstock' | 'Excellent' | 'Good' | 'Worn' | 'Rough';
export type Flaw = 'stain' | 'hole' | 'fade' | 'crack' | 'pill';
export type TagColor = 'red' | 'yellow' | 'green' | 'blue' | 'white';
export const CONDITION: Record<Condition, { mult: number; blurb: string }> = {
  Deadstock: { mult: 1.35, blurb: 'Tags still on. Never worn.' },
  Excellent: { mult: 1.12, blurb: 'Barely worn.' },
  Good: { mult: 1, blurb: 'Normal wear, nothing wrong.' },
  Worn: { mult: 0.72, blurb: 'Lived in.' },
  Rough: { mult: 0.45, blurb: 'Seen some things.' },
};
export const FLAW_TEXT: Record<Flaw, string> = { stain: 'Stain on the front', hole: 'Small holes', fade: 'Sun faded', crack: 'Cracked print', pill: 'Pilling all over' };
export const TAG_HEX: Record<TagColor, string> = { red: '#d5382c', yellow: '#f0bf2f', green: '#3f9a4f', blue: '#2f74b8', white: '#f3efe4' };

export type Rarity = 'common' | 'rare' | 'epic' | 'legendary' | 'grail';
/** How hard the reveal goes. seconds = how long the scan keeps you waiting. */
export const RARITY: Record<Rarity, { name: string; color: string; dark: string; seconds: number }> = {
  common: { name: 'Common', color: '#cdbf9f', dark: '#5d4f3a', seconds: 0.75 },
  rare: { name: 'Rare', color: '#7db4f2', dark: '#184a8c', seconds: 1 },
  epic: { name: 'Epic', color: '#bb93ef', dark: '#55278f', seconds: 1.35 },
  legendary: { name: 'Legendary', color: '#f3bd4e', dark: '#7a3f0a', seconds: 1.9 },
  grail: { name: 'Grail', color: '#fff3cf', dark: '#1d1a16', seconds: 3 },
};
export const rarityOf = (d: { tier: string; value: number }): Rarity => (d.tier === 'filler' ? 'common' : d.tier === 'mid' ? 'rare' : d.tier === 'hype' ? 'epic' : d.value < 900 ? 'legendary' : 'grail');
