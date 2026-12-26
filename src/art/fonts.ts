import '@fontsource/unifrakturcook/latin-700.css';
import '@fontsource/sedgwick-ave-display/latin-400.css';
import '@fontsource/jost/latin-400.css';
import '@fontsource/jost/latin-700.css';
import '@fontsource/jost/latin-800-italic.css';
import '@fontsource/playfair-display/latin-700.css';
import '@fontsource/bodoni-moda/latin-600.css';
import '@fontsource/archivo-black/latin-400.css';
import '@fontsource/anton/latin-400.css';
import '@fontsource/archivo-narrow/latin-700.css';
import '@fontsource/permanent-marker/latin-400.css';
import '@fontsource/yellowtail/latin-400.css';
import '@fontsource/pacifico/latin-400.css';
import '@fontsource/graduate/latin-400.css';
import '@fontsource/rye/latin-400.css';
import '@fontsource/creepster/latin-400.css';
import '@fontsource/inter/latin-400.css';
import '@fontsource/inter/latin-600.css';
import '@fontsource/inter/latin-800.css';

/** Canvas font shorthands; `$` is replaced by the size. */
export const F = {
  black: '700 $px UnifrakturCook',
  hand: '400 $px "Sedgwick Ave Display"',
  futura: '700 $px Jost',
  futuraLight: '400 $px Jost',
  futuraIt: 'italic 800 $px Jost',
  serif: '700 $px "Playfair Display"',
  didone: '600 $px "Bodoni Moda"',
  heavy: '400 $px "Archivo Black"',
  cond: '400 $px Anton',
  narrow: '700 $px "Archivo Narrow"',
  marker: '400 $px "Permanent Marker"',
  script: '400 $px Yellowtail',
  bubbly: '400 $px Pacifico',
  college: '400 $px Graduate',
  western: '400 $px Rye',
  horror: '400 $px Creepster',
  sans: '600 $px Inter',
  sansBold: '800 $px Inter',
} as const;
export type FontKey = keyof typeof F;

export const loadFonts = () =>
  Promise.all(Object.values(F).map((f) => document.fonts.load(f.replace('$', '20'), 'AaBb19').catch(() => [])));
