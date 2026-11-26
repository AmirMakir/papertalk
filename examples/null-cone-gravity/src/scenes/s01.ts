// 1. HOOK. A flash at one point; its light cone opens upward; a second cone closes down from above;
// they meet in the gold corner (Fig. 7). On "building ... out of it", more diamonds are laid around it.
import { SceneDef, V3, WHITE, clamp, dot3, ease, easeOut, lerp, orbit, rgba, sstep } from 'papertalk/kit/3d';
import { cuesOf } from '../timing';
import { diamond } from './common';

const cue = cuesOf('s01');

function flash(c: CanvasRenderingContext2D, x: number, y: number, k: number, size = 1) {
  // a sharp point and short rays, no glow
  if (k <= 0 || k >= 1) return;
  const a = 1 - k;
  c.fillStyle = rgba(WHITE, a);
  c.beginPath();
  c.arc(x, y, (2.5 + 7 * (1 - k)) * size, 0, Math.PI * 2);
  c.fill();
  c.strokeStyle = rgba(WHITE, a * 0.9);
  c.lineWidth = 1.6;
  c.lineCap = 'round';
  for (let i = 0; i < 8; i++) {
    const ang = (i * Math.PI) / 4 + 0.2;
    const r0 = (10 + 34 * easeOut(k)) * size, r1 = r0 + (14 * (1 - k) + 4) * size;
    c.beginPath();
    c.moveTo(x + r0 * Math.cos(ang), y + r0 * Math.sin(ang));
    c.lineTo(x + r1 * Math.cos(ang), y + r1 * Math.sin(ang));
    c.stroke();
  }
}

export const s01: SceneDef = {
  id: 's01',
  key: 2.9,
  paint: ({ c, t, D }) => {
    const x = t / D;
    const tFlash = 0.15, tUp = 0.72;
    const low = easeOut(clamp((t - tFlash - 0.05) / 1.15) * 0.999 + 0.001) * (t > tFlash ? 1 : 0);
    const up = t > tUp ? easeOut(clamp((t - tUp - 0.05) / 0.95)) : 0;
    const ring = sstep(1.62, 1.95, t);
    const build = sstep(cue('proposes'), cue('quantum gravity') + 0.6, t);
    const cam = orbit([0, lerp(0, 0.15, build), 0], lerp(-30, -6, ease(x)), lerp(15, 19, x), lerp(5.0, 5.9, ease(x)) + 3.6 * ease(build), 30);

    // the diamonds laid around it
    if (build > 0.001) {
      const spots: V3[] = [[2, 0, 0], [-2, 0, 0], [0, 2, 0], [0, -2, 0], [2, 2, 0], [-2, 2, 0], [2, -2, 0], [-2, -2, 0]];
      spots.forEach((sp, i) => {
        const k = sstep(i * 0.07, i * 0.07 + 0.45, build);
        if (k <= 0.001) return;
        const drop = (1 - easeOut(k)) * 0.8;
        diamond(c, cam, { center: [sp[0], sp[1] + drop, sp[2]], alpha: 0.3 * k, ring: 0.7, ringCol: WHITE, ringW: 1.6, caps: 1, n: 28, surf: 0.6, lineW: 1.3 });
      });
    }
    diamond(c, cam, { low, up, ring, caps: 0, n: 36, fronts: true });
    const P = cam.project([0, -1, 0]), Q = cam.project([0, 1, 0]);
    dot3(c, cam, [0, -1, 0], 3.2, WHITE, t > tFlash ? 0.9 : 0);
    dot3(c, cam, [0, 1, 0], 3.2, WHITE, t > tUp ? 0.9 : 0);
    flash(c, P[0], P[1], (t - tFlash) / 0.55, 1.2);
    flash(c, Q[0], Q[1], (t - tUp) / 0.45, 0.8);
  },
};
