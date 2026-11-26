// The fonts papertalk uses (src/fonts.ts), loaded so that a canvas scene can wait for them before it paints text.
import { loadFont as loadSerif } from '@remotion/google-fonts/Newsreader';
import { loadFont as loadBody } from '@remotion/google-fonts/Inter';
import { loadFont as loadMono } from '@remotion/google-fonts/JetBrainsMono';

const serifN = loadSerif('normal', { weights: ['400', '500', '600'], subsets: ['latin'] });
const serifI = loadSerif('italic', { weights: ['400', '500'], subsets: ['latin'] });
const body = loadBody('normal', { weights: ['400', '600'], subsets: ['latin'] });
const mono = loadMono('normal', { weights: ['400'], subsets: ['latin'] });

export const FONT = {
  serif: serifN.fontFamily,
  body: body.fontFamily,
  mono: mono.fontFamily,
};

/** resolves once every font is in (or failed: the frame still paints, with a fallback font) */
export const fontsReady: Promise<void> = Promise.all([
  serifN.waitUntilDone(),
  serifI.waitUntilDone(),
  body.waitUntilDone(),
  mono.waitUntilDone(),
]).then(
  () => undefined,
  () => undefined,
);
