// 3. WHY LIGHT CONES. The diamond built ray by ray: light leaving the bottom tip, light arriving at the top tip,
// meeting along the gold corner. Caps snip off both tips. Then gravity's data is laid down along each ray in turn.
import { GOLD, SceneDef, WHITE, clamp, dot3, ease, lerp, orbit, sstep, text } from 'papertalk/kit/3d';
import { cuesOf } from '../timing';
import { diamond, frontFacing, phiOf, strands } from './common';

const cue = cuesOf('s03');
const N = 32;

export const s03: SceneDef = {
  id: 's03',
  key: 3.9,
  paint: ({ c, t, D }) => {
    const x = t / D;
    const dip = ease(sstep(cue('ray by ray') - 1.4, cue('ray by ray') + 0.2, t));
    const cam = orbit([0, -0.25 * dip, 0], lerp(14, 58, ease(x)), lerp(lerp(16, 21, x), -9, dip), lerp(6.4, 5.6, dip), 30);
    const lowRays = clamp((t - (cue('light cones') - 0.3)) / 2.9);
    const upRays = clamp((t - (cue('light arriving') - 0.2)) / 2.0);
    const ringFrac = clamp(upRays * 1.12);
    const ringBoost = sstep(cue('sphere') - 0.3, cue('sphere'), t) * (1 - sstep(cue('the corner') + 0.3, cue('the corner') + 1.2, t));
    const caps = sstep(cue('the corner') + 0.9, cue('the corner') + 1.9, t);
    // the sweep that lays data along each ray
    const sw = clamp((t - (cue('ray by ray') - 0.5)) / 2.2);
    const swOn = t > cue('ray by ray') - 0.5;
    const rayMul = (i: number) => {
      if (!swOn) return 1;
      const d = sw * (N + 2) - i;
      return 1 + 0.9 * Math.max(0, 1 - Math.abs(d - 1) / 1.5);
    };
    const drawStrands = (front: boolean) => {
      if (!swOn) return;
      for (let i = 0; i < N; i++) {
        const phi = phiOf(i, N);
        if (frontFacing(cam, {}, phi) !== front) continue;
        const k = clamp(sw * (N + 2) - i);
        if (k <= 0) continue;
        strands(c, cam, {}, phi, { s0: 0.16, s1: lerp(0.16, 0.97, ease(k)), amp: 0.05, waves: 5, phase: i * 0.9, a: (front ? 1 : 0.3) * (0.7 + 0.3 * (1 - clamp(sw * (N + 2) - i - 2))), w: 1.6, which: 0 });
      }
    };
    diamond(c, cam, {
      n: N,
      low: 1,
      up: 1,
      lowRays,
      upRays,
      ring: upRays > 0 ? 1 : 0,
      ringFrac,
      ringW: 3.2 + 2 * ringBoost,
      caps,
      eps: 0.1,
      fronts: false,
      rayMul,
      inside: () => drawStrands(false),
    });
    drawStrands(true);
    dot3(c, cam, [0, -1, 0], 4, WHITE, sstep(0.1, 0.5, t) * (1 - caps));
    dot3(c, cam, [0, 1, 0], 4, WHITE, sstep(cue('light arriving') - 0.6, cue('light arriving') - 0.2, t) * (1 - caps));
    // the one label: the corner
    const la = sstep(cue('the corner') - 0.1, cue('the corner') + 0.4, t) * (1 - sstep(cue('ray by ray') - 0.8, cue('ray by ray') - 0.2, t));
    if (la > 0) {
      const p = cam.project([1, 0, 0.0]);
      const q = cam.project([1.0, 0, 0.35]);
      const px = Math.max(p[0], q[0]);
      text(c, 'corner', px + 36, p[1] + 12, { size: 44, c: GOLD, a: la, align: 'left', italic: true });
    }
  },
};
