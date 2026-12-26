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
