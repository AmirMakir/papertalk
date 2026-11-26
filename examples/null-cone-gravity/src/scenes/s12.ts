// 12. HONEST LIMITS. The diamond alone, empty inside (vacuum: pure gravity, no matter), only the gravitational
// strands on its rays. Around it, the chain of the paper's steps: most drawn solid, two dashed - the steps the
// author himself calls strong evidence rather than proof (Section 5: the existence step and what rests on it).
import { GOLD, SceneDef, V3, WHITE, clamp, dot3, ease, lerp, line3, orbit, rotX, sstep } from 'papertalk/kit/3d';
import { cuesOf } from '../timing';
import { diamond, frontFacing, phiOf, strands } from './common';

const cue = cuesOf('s12');
const STEPS = 7;
const DASHED = new Set([4, 5]); // links 4->5 and 5->6 of the 7

export const s12: SceneDef = {
  id: 's12',
  key: 8.6,
  paint: ({ c, t, D }) => {
    const cam = orbit([0, 0, 0], lerp(40, 80, t / D), 20, 5.9, 30);
    const chain = clamp((t - (cue('proposal') - 0.1)) / 3.2);
    const grav = sstep(cue('pure gravity') - 0.4, cue('pure gravity') + 0.6, t);
    const ev = sstep(cue('strong evidence') - 0.3, cue('strong evidence') + 0.4, t);
    const node = (k: number): V3 => {
      const a = (k / STEPS) * Math.PI * 2 + 2.2;
      return rotX([1.95 * Math.cos(a), 0, 1.95 * Math.sin(a)], 0.3);
    };
    const drawChain = (front: boolean) => {
      for (let k = 0; k < STEPS; k++) {
        const kk = clamp(chain * (STEPS + 1) - k);
        if (kk <= 0) continue;
        const a0 = (k / STEPS) * Math.PI * 2 + 2.2, a1 = ((k + 1) / STEPS) * Math.PI * 2 + 2.2;
        const pts: V3[] = [];
        for (let m = 0; m <= 40 * kk; m++) {
          const a = lerp(a0, a1, m / 40);
          pts.push(rotX([1.95 * Math.cos(a), 0, 1.95 * Math.sin(a)], 0.3));
        }
        const mid = pts[Math.floor(pts.length / 2)];
        const isFront = mid[2] * cam.eye[2] + mid[0] * cam.eye[0] > 0;
        if (isFront !== front) continue;
        const dashed = DASHED.has(k);
        const col = dashed ? (ev > 0 ? GOLD : WHITE) : WHITE;
        line3(c, cam, pts, col, (front ? 0.95 : 0.4) * (dashed ? lerp(0.8, 1, ev) : 1), dashed ? 2.6 : 2.2, dashed ? [10, 11] : undefined);
        const p = node(k);
        const pf = p[2] * cam.eye[2] + p[0] * cam.eye[0] > 0;
        if (pf === front) dot3(c, cam, p, 7.5, WHITE, front ? 1 : 0.45);
      }
    };
    const drawStrands = (front: boolean) => {
      if (grav <= 0) return;
      for (let i = 0; i < 30; i++) {
        const phi = phiOf(i, 30);
        if (frontFacing(cam, {}, phi) !== front) continue;
        strands(c, cam, {}, phi, { s0: 0.15, s1: 0.97, amp: 0.04, waves: 4.5, phase: i - t * 2.2, a: (front ? 0.6 : 0.2) * grav, w: 1.1 });
      }
    };
    drawChain(false);
    diamond(c, cam, { n: 30, caps: 1, ring: 0.9, ringCol: WHITE, ringW: 2.2, inside: () => drawStrands(false) });
    drawStrands(true);
    drawChain(true);
    void ease;
  },
};
