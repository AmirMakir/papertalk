// 4. A CLOCK MADE OF LIGHT. One ray runs from the bottom cap to the corner; its length is the clock (0.90 in
// units of the corner radius, cap at eps = 0.1). Then two bundles of four neighbouring rays, drawn as squares on
// successive cuts (Fig. 9): the left one meets no wave; the right one passes a gravitational wave, is squeezed
// unevenly into a parallelogram, grows more slowly, and reaches the same area later.
// The numbers are eq. (3.26c)/(3.27) for the pulse drawn here: beta(v) = 0.4 smoothstep over 0.3 < v < 0.5.
import { Camera, GOLD, SceneDef, V3, WHITE, clamp, ease, lerp, line3, number, orbit, poly3, rgba, sstep } from 'papertalk/kit/3d';
import { cuesOf } from '../timing';
import { diamond, lowPt } from './common';

const cue = cuesOf('s04');
const EPS = 0.1;
const B = 0.4;
const S = (x: number) => {
  x = clamp(x);
  return x * x * (3 - 2 * x);
};
const beta = (v: number) => B * S((v - 0.3) / 0.2);
const dbeta = (v: number) => {
  const x = (v - 0.3) / 0.2;
  return x > 0 && x < 1 ? (B * 6 * x * (1 - x)) / 0.2 : 0;
};
// tabulate u(v) = int_eps^v exp(Xi) dv', Xi(v) = int_eps^v s beta'(s)^2 ds   (eqs. 3.26c, 3.27 with rho_S = 1)
const TAB: { v: number; u: number }[] = (() => {
  const n = 4000;
  let Xi = 0, u = 0, v = EPS;
  const dv = (1 - EPS) / n;
  const out = [{ v, u }];
  for (let i = 0; i < n; i++) {
    const s = v + dv / 2;
    Xi += s * dbeta(s) ** 2 * dv;
    u += Math.exp(Xi) * dv;
    v += dv;
    out.push({ v, u });
  }
  return out;
})();
const U_SHEAR = TAB[TAB.length - 1].u; // 1.18
const U_FREE = 1 - EPS; // 0.90
/** v (the radius, in units of the corner radius) reached at clock reading u */
function vAt(u: number, sheared: boolean) {
  if (!sheared) return Math.min(1, EPS + u);
  if (u >= U_SHEAR) return 1;
  let lo = 0, hi = TAB.length - 1;
  while (hi - lo > 1) {
    const m = (lo + hi) >> 1;
    if (TAB[m].u < u) lo = m;
    else hi = m;
  }
  const a = TAB[lo], b = TAB[hi];
  return lerp(a.v, b.v, (u - a.u) / Math.max(1e-9, b.u - a.u));
}

const Y0 = -1.55, YK = 2.45, SIDE = 1.25;
/** the four corners of a cross-section at radius v with shear beta: the square is squeezed across (x) and
 *  stretched in depth (z) by e^-beta and e^beta, so its area stays the area element rho^2 */
function section(cx: number, v: number, bt: number, u: number): V3[] {
  const half = (SIDE * v) / 2;
  const corners: [number, number][] = [[1, 1], [-1, 1], [-1, -1], [1, -1]];
  return corners.map(([a, b]) => [cx + a * half * Math.exp(-bt), Y0 + YK * u, b * half * Math.exp(bt)] as V3);
}

function bundle(c: CanvasRenderingContext2D, cam: Camera, cx: number, sheared: boolean, uTop: number, alpha: number, done: number) {
  const uEnd = sheared ? U_SHEAR : U_FREE;
  const top = Math.min(uTop, uEnd);
  if (top <= 0) return;
  // the four rays
  for (let k = 0; k < 4; k++) {
    const pts: V3[] = [];
    for (let i = 0; i <= 80; i++) {
      const u = (top * i) / 80;
      const v = vAt(u, sheared);
      pts.push(section(cx, v, sheared ? beta(v) : 0, u)[k]);
    }
    line3(c, cam, pts, WHITE, 0.9 * alpha, 1.8);
  }
  // cuts every 0.15 of clock reading
  for (let u = 0; u <= top + 1e-6; u += 0.15) {
    const v = vAt(u, sheared);
    const sq = section(cx, v, sheared ? beta(v) : 0, u);
    poly3(c, cam, sq, rgba(WHITE, 0.06 * alpha));
    line3(c, cam, [...sq, sq[0]], WHITE, 0.55 * alpha, 1.3);
  }
  // the growing front
  const vt = vAt(top, sheared);
  const front = section(cx, vt, sheared ? beta(vt) : 0, top);
  poly3(c, cam, front, rgba(done > 0 ? GOLD : WHITE, (0.1 + 0.12 * done) * alpha));
  line3(c, cam, [...front, front[0]], done > 0 ? GOLD : WHITE, alpha, 2.4 + done);
}

export const s04: SceneDef = {
  id: 's04',
  key: 10.7,
  paint: ({ c, t, D }) => {
    // part A: one ray is a clock
    const toB = sstep(cue('gravitational waves') - 0.6, cue('gravitational waves') + 0.4, t);
    if (toB < 1) {
      // starts on scene 3's last camera (below the corner), then rises
      const e0 = ease(clamp(t / 1.8));
      const camA = orbit([0, -0.25, 0], lerp(58, lerp(30, 38, t / 4), e0), lerp(-9, 18, e0), lerp(5.6, lerp(6.0, 5.0, ease(clamp(t / 4))), e0), 30);
      const tr0 = cue('clock') + 0.2, tr1 = cue('corner');
      const run = clamp((t - tr0) / (tr1 - tr0));
      const s = EPS + (1 - EPS) * run;
      const phi = 0.42; // a front ray on the right
      c.globalAlpha = 1 - toB;
      diamond(c, camA, { n: 32, caps: 1, eps: EPS, ring: 0.8, ringCol: WHITE, ringW: 2.2, upA: 0.35, lowA: 0.6 });
      const a = lowPt({}, phi, EPS), b = lowPt({}, phi, s);
      if (run > 0) {
        line3(c, camA, [a, b], GOLD, 1, 4);
        const q = camA.project(b);
        c.beginPath();
        c.arc(q[0], q[1], 6, 0, Math.PI * 2);
        c.fillStyle = rgba(GOLD, 1);
        c.fill();
        number(c, (U_FREE * run).toFixed(2), q[0] + 26, q[1] + 14, { size: 52, c: GOLD, align: 'left' });
      }
      c.globalAlpha = 1;
    }
    if (toB <= 0) return;

    // part B: two bundles of four rays
    const g0c = cue('gravitational waves') + 1.0;
    const grow = clamp((t - g0c) / (cue('same area') - g0c));
    const cam = orbit([0, Y0 + YK * U_SHEAR * lerp(0.2, 0.5, ease(grow)), 0], lerp(-7, 5, clamp((t - 4) / 8)), lerp(31, 27, clamp((t - 4) / 8)), lerp(5.0, 7.0, ease(grow)), 32);
    c.globalAlpha = toB;
    const g0 = cue('gravitational waves') + 1.0, g1 = cue('same area');
    const uTop = clamp((t - g0) / (g1 - g0)) * U_SHEAR;
    const doneL = sstep(0, 0.25, (uTop - U_FREE) / 0.1);
    const doneR = sstep(cue('same area') - 0.05, cue('same area') + 0.3, t);
    // the wave: a rippled membrane across the band of clock readings where the shear acts
    const wa = sstep(cue('gravitational waves') - 0.2, cue('gravitational waves') + 0.6, t) * (1 - sstep(cue('unevenly'), cue('unevenly') + 1.2, t));
    if (wa > 0) {
      for (let j = 0; j < 9; j++) {
        const z = lerp(-1.2, 1.2, j / 8);
        const pts: V3[] = [];
        for (let i = 0; i <= 90; i++) {
          const xx = lerp(0.35, 3.3, i / 90);
          const y = Y0 + YK * 0.31 + 0.09 * Math.sin(5.5 * xx - 7 * t + j * 0.4) * Math.sin((Math.PI * i) / 90);
          pts.push([xx, y, z]);
        }
        line3(c, cam, pts, WHITE, 0.42 * wa, 1.2);
      }
    }
    bundle(c, cam, -1.45, false, uTop, 1, doneL);
    bundle(c, cam, 1.45, true, uTop, 1, doneR);

    // readings
    const labL = cam.project([-1.45 + SIDE * 0.55, Y0 + YK * Math.min(uTop, U_FREE), 0]);
    const labR = cam.project([1.45 + SIDE * 0.75, Y0 + YK * Math.min(uTop, U_SHEAR), 0]);
    if (uTop > 0.01) {
      number(c, Math.min(uTop, U_FREE).toFixed(2), labL[0] + 20, labL[1] + 14, { size: 48, c: doneL > 0 ? GOLD : WHITE, align: 'left' });
      number(c, Math.min(uTop, U_SHEAR).toFixed(2), labR[0] + 20, labR[1] + 14, { size: 48, c: doneR > 0 ? GOLD : WHITE, align: 'left' });
    }
    // how much later: a dashed level from the left finish across
    if (doneL > 0) {
      const yA = Y0 + YK * U_FREE;
      line3(c, cam, [[-0.6, yA, 0], [2.4, yA, 0]], WHITE, 0.5 * doneL, 1.4, [6, 8]);
    }
    // same area, different shape: the left square, dashed, laid on the right one's top
    if (doneR > 0) {
      const sq = section(1.45, 1, 0, U_SHEAR);
      line3(c, cam, [...sq, sq[0]], GOLD, 0.75 * doneR, 1.6, [7, 7]);
    }
    c.globalAlpha = 1;
  },
};
