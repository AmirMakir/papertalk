// 7. GLUE THE DIAMONDS. One clean wall of diamonds, laid like bricks: stacked cap to cap (Fig. 19) and side by
// side, corner to corner, seen nearly head-on so nothing overlaps. One seam is picked out: there the states that
// can pass through it open as a gold fan (wavy lenses, shorter and shorter wavelengths) and fold back into one
// line, the slice. The small gauge is the real sum of |<phi|U2|e_a><e_a|U1|psi>| over the first N states for two
// unit vectors (a_k ~ 1/k, b_k ~ (k+6)^-0.8): by Cauchy-Schwarz (eq. 4.30) it can never pass 1.
import { GOLD, SceneDef, V3, WHITE, clamp, ease, easeOut, lerp, line3, number, orbit, rgba, sstep } from 'papertalk/kit/3d';
import { cuesOf } from '../timing';
import { diamond } from './common';

const cue = cuesOf('s07');
const EPS = 0.13;
const DY = 2 - 2 * EPS; // stacked cap to cap
const SEAM_Y = -1 + EPS; // between the centre diamond and the one below

const GAUGE = (() => {
  const M = 2_000_000;
  let na = 0, nb = 0;
  for (let k = 1; k < M; k++) {
    na += 1 / (k * k);
    nb += Math.pow(k + 6, -1.6);
  }
  nb += Math.pow(M + 6, -0.6) / 0.6;
  na += 1 / M;
  const c0 = 1 / Math.sqrt(na * nb);
  return (N: number) => {
    let s = 0;
    const n = Math.floor(N);
    for (let k = 1; k <= Math.min(n, 4000); k++) s += (c0 / k) * Math.pow(k + 6, -0.8);
    if (n > 4000) s += (c0 * (Math.pow(4000, -0.8) - Math.pow(n, -0.8))) / 0.8;
    return s;
  };
})();

const BRICKS: { i: number; j: number }[] = [];
for (let j = -1; j <= 1; j++) for (let i = -2; i <= 2; i++) BRICKS.push({ i, j });
const ORDER = [7, 2, 12, 6, 8, 1, 3, 11, 13, 5, 9, 0, 4, 10, 14];

export const s07: SceneDef = {
  id: 's07',
  key: 6.2,
  paint: ({ c, t }) => {
    const push = ease(sstep(cue('every seam') - 1.0, cue('add up every state') - 0.1, t));
    const pull = ease(sstep(cue('never blow up') - 0.8, cue('never blow up') + 1.0, t));
    const z = push * (1 - 0.6 * pull);
    const cam = orbit([lerp(0, 0.35, z), lerp(0, SEAM_Y, z), 0], lerp(7, 2, clamp(t / 13)), lerp(10, 7, z), lerp(15.5, 9.4, z), 30);
    const seamHi = sstep(cue('every seam') - 0.4, cue('every seam') + 0.3, t);
    // the wall
    BRICKS.forEach(({ i, j }, n) => {
      const order = ORDER.indexOf(n);
      const k = easeOut(clamp((t - 0.15 - order * 0.12) / 0.55));
      if (k <= 0) return;
      const focus = i === 0 && (j === 0 || j === -1);
      const a = k * (focus ? 1 : lerp(1, 0.45, seamHi));
      diamond(c, cam, { center: [2 * i, j * DY + (1 - k) * 1.4, 0], caps: 1, eps: EPS, n: 22, alpha: a, ring: 0.85, ringCol: WHITE, ringW: 1.7, lineW: 1.5, surf: 0.55 });
    });

    // the fan of states at the one seam, in the plane facing us
    const open = sstep(cue('add up every state') - 0.3, cue('pass through it') + 0.4, t) * (1 - sstep(cue('probabilities') - 0.1, cue('add up to one') + 0.4, t));
    const fanA = sstep(cue('add up every state') - 0.5, cue('add up every state'), t);
    const more = sstep(cue('tiny wavelength') - 0.8, cue('tiny wavelength') + 0.4, t);
    if (fanA > 0) {
      const K = 5 + Math.round(4 * more); // per side
      for (const side of [-1, 1]) {
        for (let k = 0; k < K; k++) {
          const appear = clamp((t - (cue('add up every state') - 0.3) - k * 0.12) / 0.35) * (k >= 5 ? more : 1);
          if (appear <= 0) continue;
          const ang = lerp(-0.62, 0.62, K === 1 ? 0.5 : k / (K - 1)) * open;
          const dir: [number, number] = [side * Math.cos(ang), Math.sin(ang)];
          const Lk = 0.95 * appear;
          const waves = 2 + 2 * k;
          const w = Math.pow(1 / (k + 1), 0.5);
          for (const s2 of [-1, 1]) {
            const pts: V3[] = [];
            for (let m = 0; m <= 90; m++) {
              const u = m / 90;
              const lens = Math.sin(Math.PI * u) * (0.075 + 0.04 * Math.sin(Math.PI * 2 * waves * u + t * 3) * Math.sin(Math.PI * u));
              const along = 0.1 + Lk * u;
              pts.push([dir[0] * along - dir[1] * lens * s2, SEAM_Y + dir[1] * along + dir[0] * side * lens * s2, 0.02]);
            }
            line3(c, cam, pts, GOLD, fanA * (0.35 + 0.65 * w), k >= 5 ? 1.3 : 1.9);
          }
        }
      }
      // folded back into one: the slice through the seam
      const one = sstep(cue('add up to one') - 0.5, cue('add up to one') + 0.5, t);
      if (one > 0) line3(c, cam, [[-1.05, SEAM_Y, 0.02], [1.05, SEAM_Y, 0.02]], GOLD, one, 3.4);
    }

    // the gauge: small and quiet
    const gA = sstep(cue('pass through it') - 0.4, cue('pass through it') + 0.4, t) * 0.9;
    if (gA > 0) {
      const N = Math.pow(10, 6 * clamp((t - cue('pass through it')) / (cue('never blow up') - cue('pass through it'))));
      const v = GAUGE(Math.max(1, N));
      const gx = 1760, gTop = 400, gBot = 700, gw = 12;
      const yv = gBot - (gBot - gTop) * v;
      c.globalAlpha = gA;
      c.fillStyle = rgba(GOLD, 0.8);
      c.fillRect(gx - gw / 2, yv, gw, gBot - yv);
      c.strokeStyle = rgba(WHITE, 0.45);
      c.lineWidth = 1.4;
      c.strokeRect(gx - gw / 2, gTop, gw, gBot - gTop);
      c.setLineDash([5, 6]);
      c.beginPath();
      c.moveTo(gx - 28, gTop);
      c.lineTo(gx + 28, gTop);
      c.stroke();
      c.setLineDash([]);
      number(c, '1', gx + 44, gTop + 11, { size: 32, align: 'left', a: 0.8 });
      c.globalAlpha = 1;
    }
  },
};
