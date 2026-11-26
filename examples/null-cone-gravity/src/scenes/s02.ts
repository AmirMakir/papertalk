// 2. THE PROBLEM. A fixed sheet of spacetime with small gold ripples riding on it. At high energies the
// ripples sharpen and their peaks shoot off to infinity. Then the sheet itself heaves: its own ruler and clock
// lines (gold, with ticks) stretch and bunch, and the ripples lose their footing.
import { Camera, Ctx, GOLD, RGB, SceneDef, V3, WHITE, clamp, ease, gauss, hash1, lerp, line3, noise1, orbit, sstep } from 'papertalk/kit/3d';
import { cuesOf } from '../timing';

const cue = cuesOf('s02');
const X0 = -5.2, X1 = 5.2, Z0 = -4, Z1 = 4;

type Field = { heave: number; t: number };
/** the sheet: vertical heave plus a lateral stretch, so rulers really change length */
function sheet(x: number, z: number, f: Field): V3 {
  const { heave: hv, t } = f;
  const y = hv * (0.5 * Math.sin(0.62 * x + 0.9 * t) * Math.cos(0.45 * z - 0.6 * t) + 0.32 * Math.sin(0.33 * x - 0.71 * z + 1.3 * t + 1.0));
  const dx = hv * 0.28 * Math.sin(0.8 * x - 1.1 * t + 0.4 * z);
  const dz = hv * 0.22 * Math.sin(0.7 * z + 0.9 * t + 0.3 * x);
  return [x + dx, y, z + dz];
}

const PACKETS = [
  { x: -2.6, z: 1.2, dx: 0.8, dz: -0.3, ph: 0.0 },
  { x: 1.4, z: -1.6, dx: -0.5, dz: 0.7, ph: 1.3 },
  { x: 2.6, z: 1.9, dx: -0.7, dz: -0.6, ph: 2.1 },
];

function strokeFogged(c: Ctx, cam: Camera, pts: V3[], col: RGB, a: number, w: number) {
  // draw in short runs whose alpha falls off with distance
  const run = 8;
  for (let i = 0; i < pts.length - 1; i += run) {
    const seg = pts.slice(i, Math.min(pts.length, i + run + 1));
    const d = cam.project(seg[Math.floor(seg.length / 2)])[2];
    const fog = clamp(1 - (d - 7) / 9, 0.18, 1);
    line3(c, cam, seg, col, a * fog, w);
  }
}

export const s02: SceneDef = {
  id: 's02',
  key: 7.7,
  paint: ({ c, t, D }) => {
    const x = t / D;
    const cam = orbit([0, -0.2, 0], lerp(28, 40, ease(x)), lerp(30, 26, x), 10.2, 34);
    const draw = ease(clamp(t / 1.6));
    const rip = sstep(cue('ripples on top') - 1.2, cue('ripples on top') + 0.2, t);
    const blow = sstep(cue('blow up into infinities') - 0.9, cue('blow up into infinities') + 0.5, t) * (1 - sstep(9.0, 9.8, t));
    const heave = sstep(cue('no fixed stage') - 0.6, cue('no fixed stage') + 1.4, t);
    const lose = sstep(cue('no fixed stage'), cue('made of gravity'), t);
    const ruler = sstep(cue('rulers and clocks') - 0.3, cue('rulers and clocks') + 0.5, t);
    const f: Field = { heave: heave * (1 + 0.15 * Math.sin(t * 1.7)), t };

    // the white sheet
    const N = 90;
    const step = 0.4;
    for (let zi = 0; zi <= Math.round((Z1 - Z0) / step); zi++) {
      const z = Z0 + zi * step;
      const reach = clamp(draw * 1.4 - Math.abs(z) / 8);
      if (reach <= 0) continue;
      const pts: V3[] = [];
      for (let i = 0; i <= N; i++) {
        const xx = lerp(0, X1, (i / N) * reach);
        pts.push(sheet(xx, z, f));
      }
      const neg = pts.map((p, i) => sheet(-lerp(0, X1, (i / N) * reach), z, f));
      strokeFogged(c, cam, pts, WHITE, 0.55, 1.2);
      strokeFogged(c, cam, neg, WHITE, 0.55, 1.2);
    }
    for (let xi = 0; xi <= Math.round((X1 - X0) / step); xi++) {
      const xx = X0 + xi * step;
      const reach = clamp(draw * 1.4 - Math.abs(xx) / 10);
      if (reach <= 0) continue;
      const pts: V3[] = [], neg: V3[] = [];
      for (let i = 0; i <= N; i++) {
        pts.push(sheet(xx, lerp(0, Z1, (i / N) * reach), f));
        neg.push(sheet(xx, -lerp(0, Z1, (i / N) * reach), f));
      }
      strokeFogged(c, cam, pts, WHITE, 0.55, 1.2);
      strokeFogged(c, cam, neg, WHITE, 0.55, 1.2);
    }

    // the ruler (space) and the clock (time) lines of the sheet itself, with ticks
    if (ruler > 0.001) {
      const zR = 0.4, xC = -1.2;
      const rl: V3[] = [], cl: V3[] = [];
      for (let i = 0; i <= 120; i++) {
        rl.push(sheet(lerp(-4.4, 4.4, i / 120), zR, f));
        cl.push(sheet(xC, lerp(-3.6, 3.6, i / 120), f));
      }
      line3(c, cam, rl, GOLD, ruler, 2.6);
      line3(c, cam, cl, GOLD, ruler, 2.6);
      for (let k = -11; k <= 11; k++) {
        const xx = k * 0.4;
        const p = sheet(xx, zR, f);
        line3(c, cam, [[p[0], p[1], p[2] - 0.13], [p[0], p[1], p[2] + 0.13]], GOLD, ruler, 2.2);
      }
      for (let k = -9; k <= 9; k++) {
        const zz = k * 0.4;
        const p = sheet(xC, zz, f);
        line3(c, cam, [[p[0] - 0.13, p[1], p[2]], [p[0] + 0.13, p[1], p[2]]], GOLD, ruler, 2.2);
      }
    }

    // gold ripples riding on the sheet
    if (rip > 0.001) {
      const ripA = rip * (1 - lose) * (1 - ruler * 0.6);
      const kk = lerp(3.2, 9, blow);
      PACKETS.forEach((pk, pi) => {
        const tt = t - 2.5;
        const jx = lose * 0.6 * noise1(t * 3 + pi * 10, pi), jz = lose * 0.6 * noise1(t * 3 + pi * 10 + 5, pi + 3);
        const cx = pk.x + pk.dx * tt * 0.25 + jx, cz = pk.z + pk.dz * tt * 0.25 + jz;
        const dl = Math.hypot(pk.dx, pk.dz);
        const ux = pk.dx / dl, uz = pk.dz / dl;
        const sig = 0.75;
        const amp = 0.2 * (1 + 0.6 * blow);
        const h = (px: number, pz: number) => {
          const along = (px - cx) * ux + (pz - cz) * uz;
          const env = gauss(Math.hypot(px - cx, pz - cz), 0, sig);
          return { y: amp * env * Math.sin(kk * along - 4 * t + pk.ph), env };
        };
        // wave profiles along the direction of travel, side by side across it
        const M = 13, half = 1.5, R = 90;
        for (let j = 0; j <= M; j++) {
          const v = lerp(-half, half, j / M);
          const run: V3[] = [];
          const flush = () => {
            if (run.length > 1) line3(c, cam, run, GOLD, ripA * 0.95, 1.6);
            run.length = 0;
          };
          for (let i = 0; i <= R; i++) {
            const u = lerp(-half, half, i / R);
            const px = cx + u * ux - v * uz, pz = cz + u * uz + v * ux;
            const { y, env } = h(px, pz);
            if (env < 0.1) {
              flush();
              continue;
            }
            const base = sheet(px, pz, f);
            const off = lose * 0.5 * noise1(px * 1.3 + t * 2, pi + 7);
            run.push([base[0], base[1] + y + 0.02 + off, base[2]]);
          }
          flush();
        }
        // at high energy the peaks run away to infinity
        if (blow > 0.001) {
          const run = sstep(0.25, 1, blow);
          for (let s = 0; s < 9; s++) {
            const a = hash1(pi * 31 + s) * Math.PI * 2, r = hash1(pi * 57 + s * 3) * 0.75;
            const px = cx + r * Math.cos(a), pz = cz + r * Math.sin(a);
            const base = sheet(px, pz, f);
            const env = gauss(r, 0, sig);
            const hgt = 0.15 + 0.1 / Math.max(0.012, 1 - run * (0.8 + 0.2 * hash1(s + pi * 9))) * env;
            line3(c, cam, [[base[0], base[1], base[2]], [base[0], base[1] + hgt, base[2]]], GOLD, blow * (1 - lose), 1.8);
          }
        }
      });
    }
  },
};
