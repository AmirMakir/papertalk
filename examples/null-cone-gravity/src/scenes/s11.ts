// 11. EINSTEIN COMES BACK. Zooming out, the many small diamonds blur into one smooth curved sheet (the classical
// solution, Section 6). Graviton ripples (gold) ride on it; averaged, they bend it a little further: the one-loop
// term <E2[h,h]> in eq. (6.13). The gold centre lines show the extra bend.
import { GOLD, SceneDef, V3, WHITE, circlePts, clamp, ease, gauss, lerp, line3, orbit, sstep } from 'papertalk/kit/3d';
import { cuesOf } from '../timing';

const cue = cuesOf('s11');
const EXT = 4.2;
const PACKETS = [
  [-1.8, 1.2, 0.8, -0.4],
  [1.5, -1.4, -0.5, 0.8],
  [0.6, 2.2, 0.2, -0.9],
  [-1.2, -2.0, 0.7, 0.6],
];

export const s11: SceneDef = {
  id: 's11',
  key: 6.3,
  paint: ({ c, t, D }) => {
    const zoom = ease(sstep(0, cue('Einstein\'s equations') + 0.6, t));
    const cam = orbit([0, -0.2, 0], lerp(14, 26, t / D), lerp(38, 26, zoom), lerp(3.4, 15.5, zoom), 32);
    const rip = sstep(cue('first quantum correction') - 0.4, cue('first quantum correction') + 0.4, t) * (1 - sstep(cue('averaged ripples') + 0.3, cue('averaged ripples') + 1.6, t));
    const bend = sstep(cue('averaged ripples') - 0.2, cue('bending the geometry') + 0.3, t);
    const kap = 0.5 + 0.16 * bend;
    const base = (x: number, z: number) => (kap * (x * x - z * z)) / 10;
    const ripple = (x: number, z: number) => {
      let y = 0;
      for (const [px, pz, dx, dz] of PACKETS) {
        const cx = px + dx * t * 0.3, cz = pz + dz * t * 0.3;
        const along = (x - cx) * dx + (z - cz) * dz;
        y += 0.16 * gauss(Math.hypot(x - cx, z - cz), 0, 0.6) * Math.sin(8 * along - 5 * t);
      }
      return y;
    };
    const P = (x: number, z: number, withRip: boolean): V3 => [x, base(x, z) + (withRip ? rip * ripple(x, z) : 0), z];

    // the smooth sheet
    const sheetA = sstep(0.25, 1, zoom);
    if (sheetA > 0) {
      const step = 0.35;
      for (let k = -12; k <= 12; k++) {
        const v = k * step;
        const a: V3[] = [], b: V3[] = [];
        for (let i = 0; i <= 80; i++) {
          const u = lerp(-EXT, EXT, i / 80);
          a.push(P(u, v, false));
          b.push(P(v, u, false));
        }
        line3(c, cam, a, WHITE, 0.5 * sheetA, 1.2);
        line3(c, cam, b, WHITE, 0.5 * sheetA, 1.2);
      }
    }
    // gold ripples riding on it: wave profiles along each packet's direction
    if (rip > 0) {
      for (const [px0, pz0, dx, dz] of PACKETS) {
        const cx = px0 + dx * t * 0.3, cz = pz0 + dz * t * 0.3;
        const l = Math.hypot(dx, dz), ux = dx / l, uz = dz / l;
        for (let j = 0; j <= 10; j++) {
          const v = lerp(-1.1, 1.1, j / 10);
          const run: V3[] = [];
          for (let i = 0; i <= 70; i++) {
            const u = lerp(-1.3, 1.3, i / 70);
            const x = cx + u * ux - v * uz, z = cz + u * uz + v * ux;
            if (gauss(Math.hypot(x - cx, z - cz), 0, 0.6) < 0.12) continue;
            const p = P(x, z, true);
            run.push([p[0], p[1] + 0.01, p[2]]);
          }
          if (run.length > 1) line3(c, cam, run, GOLD, rip * 0.9, 1.5);
        }
      }
    }
    // the bend: the centre lines, before (dashed white) and after (gold)
    if (bend > 0) {
      const a: V3[] = [], b: V3[] = [], a0: V3[] = [], b0: V3[] = [];
      for (let i = 0; i <= 100; i++) {
        const u = lerp(-EXT, EXT, i / 100);
        a.push(P(u, 0, false));
        b.push(P(0, u, false));
        a0.push([u, (0.5 * u * u) / 10, 0]);
        b0.push([0, (-0.5 * u * u) / 10, u]);
      }
      line3(c, cam, a0, WHITE, 0.6 * bend, 1.4, [6, 8]);
      line3(c, cam, b0, WHITE, 0.6 * bend, 1.4, [6, 8]);
      line3(c, cam, a, GOLD, bend, 3);
      line3(c, cam, b, GOLD, bend, 3);
    }
    // the many small diamonds, which blur away as we pull back
    const dA = 1 - sstep(0.1, 0.75, zoom);
    if (dA > 0) {
      const sp = 0.7;
      for (let i = -6; i <= 6; i++)
        for (let j = -6; j <= 6; j++) {
          const x = i * sp, z = j * sp;
          const ctr = P(x, z, false);
          const R = sp * 0.42;
          const n = 10;
          for (let g = 0; g < n; g++) {
            const ph = (g / n) * Math.PI * 2 + 0.3;
            const rim: V3 = [ctr[0] + R * Math.cos(ph), ctr[1], ctr[2] + R * Math.sin(ph)];
            line3(c, cam, [[ctr[0], ctr[1] - R, ctr[2]], rim, [ctr[0], ctr[1] + R, ctr[2]]], WHITE, 0.45 * dA, 1.1);
          }
          line3(c, cam, circlePts(ctr, R, 36), GOLD, 0.8 * dA, 1.6);
        }
    }
    void clamp;
  },
};
