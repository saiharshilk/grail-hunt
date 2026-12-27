import type { FontKey } from '../art/fonts';
import type { Brand, Tier } from './types';

/** Where most of the cheap stuff is made. */
export const ASIA = ['Bangladesh', 'Vietnam', 'China', 'Cambodia', 'Honduras', 'Pakistan'];
/** id, name, tier, label background, label ink, label font, made in, label text, small print */
export const brand = (id: string, name: string, tier: Tier, bg: string, fg: string, font: FontKey, made: string[] = ASIA, text?: string, sub?: string): Brand =>
  ({ id, name, tier, label: { bg, fg, font, text, sub }, made });

