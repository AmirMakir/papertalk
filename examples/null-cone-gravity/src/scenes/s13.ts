// 13. END. The diamond turns slowly. The acknowledgements' line (p. 54): GPT-6 Astra, ~400M tokens.
// Last card: Venkatesa Chandrasekaran · Stanford · arXiv 2611.34924.
import { GOLD, SceneDef, WHITE, clamp, ease, lerp, orbit, sstep, text } from 'papertalk/kit/3d';
import { cuesOf } from '../timing';
import { diamond } from './common';

const cue = cuesOf('s13');

export const s13: SceneDef = {
  id: 's13',
  key: 11.0,
  paint: ({ c, t, D }) => {
    // the card comes in only after the last line has gone, so the two never overlap
    const c0 = cue('400 million tokens') + 1.25;
    const card = ease(sstep(c0, c0 + 0.6, t));
    const gone = sstep(c0 - 0.45, c0 - 0.05, t);
    const e0 = ease(clamp(t / 2));
    const cam = orbit([0, lerp(lerp(0, -0.2, e0), -0.75, card), 0], 80 + t * 5, lerp(20, 18, e0), lerp(lerp(5.9, 6.6, e0), 8.2, card), 30);
    diamond(c, cam, { n: 32, caps: 1, ring: 1 });
    const astra = sstep(cue('GPT-6 Astra') - 0.2, cue('GPT-6 Astra') + 0.4, t) * (1 - gone);
    const tok = sstep(cue('400 million tokens') - 0.2, cue('400 million tokens') + 0.4, t) * (1 - gone);
    text(c, 'GPT-6 Astra', 960, 930, { size: 54, a: astra });
    text(c, '~400M tokens', 960, 1000, { size: 38, a: tok * 0.8, c: GOLD });
    text(c, 'Venkatesa Chandrasekaran', 960, 875, { size: 60, a: card, weight: 500 });
    text(c, 'Stanford  ·  arXiv 2611.34924', 960, 945, { size: 36, a: card * 0.72 });
    void D;
    void WHITE;
  },
};
