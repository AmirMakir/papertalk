// 8. THE CHECK: A PAIR OF GRAVITONS. On the incoming cone a graviton pair is created low and annihilated higher
// up, at shorter and shorter wavelengths (Fig. 20). Then the true plot, for s = A/(4 G hbar) = 50:
//   white: the third-order term of the expansion in G_N, s^3 |Im| = sum_{k<=N} 1/k   (eq. 4.34) - climbs like log N
//   gold:  the same quantity summed first, s^3 |Im| of 2 sum (dq_k)^4 e^{-2ik/s} = (s/2) sum sin(2k/s)/k^2 (eq. 4.33)
//          - follows the white one while k << s, then settles on (s/2) Cl2(2/s) = 4.219 = 1 - log 2 + log s.
import { Ctx, GOLD, SceneDef, V3, WHITE, add, clamp, ease, lerp, line3, mul, number, orbit, path2, rgba, sstep, text } from 'papertalk/kit/3d';
import { cuesOf } from '../timing';
import { diamond, frontFacing, phiOf, rayFrame } from './common';

const cue = cuesOf('s08');
const S = 50;
const NMAX = 1e6;
const EXACT = 3000;
const H: number[] = [0], G: number[] = [0];
for (let k = 1; k <= EXACT; k++) {
  H.push(H[k - 1] + 1 / k);
  G.push(G[k - 1] + ((S / 2) * Math.sin((2 * k) / S)) / (k * k));
}
// (s/2) Cl2(2/s), by quadrature of Cl2(x) = -int_0^x log(2 sin(t/2)) dt
const LIMIT = (() => {
  const x = 2 / S, n = 20000;
  let cl = 0;
  for (let i = 0; i < n; i++) {
    const tt = ((i + 0.5) * x) / n;
    cl += (-Math.log(2 * Math.sin(tt / 2)) * x) / n;
  }
  return (S / 2) * cl;
})();
const Hn = (n: number) => (n <= EXACT ? H[Math.floor(n)] : Math.log(n) + 0.5772156649 + 1 / (2 * n) - 1 / (12 * n * n));
const Gn = (n: number) => (n <= EXACT ? G[Math.floor(n)] : LIMIT);

// plot frame
const PX0 = 300, PX1 = 1640, PY0 = 880, PY1 = 170, YMAX = 15.5;
const px = (n: number) => PX0 + ((PX1 - PX0) * Math.log10(n)) / 6;
const py = (v: number) => PY0 - ((PY0 - PY1) * v) / YMAX;

/** the staircase of partial sums up to nTo, drawn as true steps where they are visible */
function stairs(f: (n: number) => number, nTo: number): [number, number][] {
  const pts: [number, number][] = [[px(1), py(f(1))]];
  let n = 1;
  while (n < nTo) {
    const next = n < 400 ? n + 1 : Math.min(nTo, Math.ceil(n * 1.01));
    const nn = Math.min(next, nTo);
    pts.push([px(nn), py(f(n))]);
    pts.push([px(nn), py(f(nn))]);
    n = nn;
  }
  return pts;
}

function drawAxes(c: Ctx, a: number) {
  if (a <= 0) return;
  path2(c, [[PX0, PY1 - 20], [PX0, PY0], [PX1 + 30, PY0]], { c: WHITE, a: 0.8 * a, w: 1.6 });
  const labels = ['1', '10', '100', '10³', '10⁴', '10⁵', '10⁶'];
  labels.forEach((l, i) => {
    const x = px(Math.pow(10, i));
    path2(c, [[x, PY0], [x, PY0 + 12]], { c: WHITE, a: 0.8 * a, w: 1.4 });
    number(c, l, x, PY0 + 54, { size: 32, a: 0.75 * a });
  });
  [0, 5, 10, 15].forEach((v) => {
    const y = py(v);
    path2(c, [[PX0 - 12, y], [PX0, y]], { c: WHITE, a: 0.8 * a, w: 1.4 });
    number(c, String(v), PX0 - 26, y + 11, { size: 32, a: 0.75 * a, align: 'right' });
  });
  text(c, 'N', PX1 + 56, PY0 + 12, { size: 40, italic: true, a: 0.85 * a });
}

export const s08: SceneDef = {
  id: 's08',
  key: 13.4,
  paint: ({ c, t, D }) => {
    const toPlot = sstep(cue('expand first') - 1.1, cue('expand first') - 0.1, t);
    if (toPlot < 1) {
      const x = t / D;
      const az = lerp(62, 74, x);
      const cam = orbit([0, -0.4, 0], az, 12, lerp(3.0, 2.8, x), 32);
      c.globalAlpha = 1 - toPlot;
      // the ray facing the camera carries the first pair; the others sit on its neighbours
      const phiF = Math.PI / 2 - (az * Math.PI) / 180;
      const pairs: { phi: number; k: number; t0: number; dur: number }[] = [];
      pairs.push({ phi: phiF, k: 2, t0: cue('pair of gravitons') - 0.2, dur: cue('disappears again') + 0.6 - (cue('pair of gravitons') - 0.2) });
      for (let j = 0; j < 9; j++) pairs.push({ phi: phiF + (j % 2 ? 1 : -1) * (0.3 + 0.27 * Math.floor(j / 2)), k: 3 + j, t0: cue('every wavelength') - 1.0 + j * 0.18, dur: 1.5 });
      const drawPairs = (front: boolean) => {
        for (const P of pairs) {
          if (frontFacing(cam, {}, P.phi) !== front) continue;
          const g = (t - P.t0) / P.dur;
          if (g <= 0 || g >= 1) continue;
          const grow = ease(clamp(g / 0.45));
          const vanish = clamp((g - 0.72) / 0.28);
          const s0 = 0.25, s1 = 0.85;
          const sa = lerp(s0, s1, vanish), sb = lerp(s0, s1, grow);
          for (const side of [-1, 1]) {
            const pts: V3[] = [];
            for (let m = 0; m <= 120; m++) {
              const u = m / 120;
              const s = lerp(s0, s1, u);
              if (s < sa || s > sb) continue;
              const { p, b } = rayFrame({}, P.phi, s);
              const lens = Math.sin(Math.PI * u) * 0.2 * s;
              const wig = 0.05 * s * Math.sin(Math.PI * 2 * P.k * u) * Math.sin(Math.PI * u);
              pts.push(add(p, mul(b, side * (lens + wig))));
            }
            line3(c, cam, pts, GOLD, front ? 1 : 0.35, 2.4);
          }
        }
      };
      diamond(c, cam, { n: 30, caps: 1, up: 0, lowA: 0.75, ring: 0.8, ringCol: WHITE, ringW: 2, inside: () => drawPairs(false) });
      drawPairs(true);
      c.globalAlpha = 1;
    }
    if (toPlot <= 0) return;

    // the plot
    drawAxes(c, toPlot);
    const w0 = cue('expand first'), w1 = cue('climbs forever') + 0.6;
    const nW = Math.pow(NMAX, clamp((t - w0) / (w1 - w0)));
    const g0 = cue('sum first') - 0.2, g1 = cue('finite number') - 0.2;
    const nG = Math.pow(NMAX, clamp((t - g0) / (g1 - g0)));
    if (t > g0) path2(c, stairs(Gn, nG), { c: GOLD, a: 1, w: 3.4 });
    if (t > w0) path2(c, stairs(Hn, nW), { c: WHITE, a: 0.95, w: 2.4 });
    // the settled value
    const fin = sstep(cue('finite number') - 0.3, cue('finite number') + 0.4, t);
    if (fin > 0) {
      const y = py(LIMIT);
      c.globalAlpha = fin;
      path2(c, [[px(1), y], [PX1, y]], { c: GOLD, a: 0.6, w: 1.4, dash: [6, 9] });
      number(c, LIMIT.toFixed(2), PX1 + 24, y + 14, { size: 46, c: GOLD, align: 'left' });
      c.globalAlpha = 1;
    }
    const sLab = sstep(cue('sum first'), cue('sum first') + 0.6, t);
    if (sLab > 0) text(c, 's = 50', px(3e4), py(LIMIT) + 64, { size: 34, c: GOLD, a: 0.85 * sLab, italic: true });
    // the white end keeps going
    if (nW > 3e5) {
      const ex = px(nW), ey = py(Hn(nW));
      c.fillStyle = rgba(WHITE, 0.95);
      c.beginPath();
      const bx = px(nW / 3), by = py(Hn(nW / 3));
      const l = Math.hypot(ex - bx, ey - by) || 1;
      const dx = (ex - bx) / l, dy = (ey - by) / l;
      c.moveTo(ex + dx * 18, ey + dy * 18);
      c.lineTo(ex - dy * 8 - dx * 4, ey + dx * 8 - dy * 4);
      c.lineTo(ex + dy * 8 - dx * 4, ey - dx * 8 - dy * 4);
      c.closePath();
      c.fill();
    }
  },
};
