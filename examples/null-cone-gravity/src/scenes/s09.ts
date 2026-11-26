// 9. A DIAMOND HOLDS FINITELY MANY STATES.
// Left, the 2D toy (JT gravity, eq. 2.14): one clock distribution |h(u)|^2 (the white bump inside a flat diamond)
// and one state Psi_n = h(u) exp(2 pi i n F(u)), drawn as a gold helix that winds n times. The bump never changes
// while n ticks up 1, 2, 3 ... : the same clock probabilities, more and more different states, without end.
// Right, the 4D diamond: waves on the rays slow its clock, so a limit on the clock caps how far the corner can
// grow (dashed). Its allowed corner areas come in steps (Section 5.2, "at most d_D distinct values"): a few rings, then no more fit.
import { Camera, Ctx, GOLD, SceneDef, V3, WHITE, circlePts, clamp, ease, lerp, line3, number, orbit, poly3, rgba, sstep } from 'papertalk/kit/3d';
import { cuesOf } from '../timing';
import { diamond, frontFacing, phiOf, strands } from './common';

const cue = cuesOf('s09');

// the clock distribution on [0,1] and its cumulative F
const NU = 400;
const P: number[] = [], F: number[] = [];
(() => {
  let acc = 0;
  for (let i = 0; i <= NU; i++) {
    const u = i / NU;
    const p = Math.exp(-((u - 0.5) ** 2) / (2 * 0.16 ** 2)) * Math.sin(Math.PI * u);
    P.push(p);
    acc += p;
    F.push(acc);
  }
  const tot = F[NU];
  for (let i = 0; i <= NU; i++) F[i] /= tot;
  const pm = Math.max(...P);
  for (let i = 0; i <= NU; i++) P[i] /= pm;
})();
const L = 1.5; // half-width of the flat diamond

function helix(c: Ctx, cam: Camera, n: number, z0: number, a: number, w: number, grow = 1) {
  const pts: V3[] = [];
  const M = Math.max(240, Math.ceil(n * 70));
  for (let i = 0; i <= M * grow; i++) {
    const u = i / M;
    const k = Math.round(u * NU);
    const r = 0.46 * Math.sqrt(P[k]);
    const ph = 2 * Math.PI * n * F[k];
    pts.push([-L + 2 * L * u, r * Math.cos(ph), z0 + r * Math.sin(ph)]);
  }
  line3(c, cam, pts, GOLD, a, w);
}
function bump(c: Ctx, cam: Camera, z0: number, a: number) {
  // the clock's probability |h(u)|^2, below the axis, in the plane of the flat diamond
  const top: V3[] = [];
  for (let i = 0; i <= 120; i++) {
    const u = i / 120;
    top.push([-L + 2 * L * u, -0.72 + 0.55 * P[Math.round(u * NU)], z0]);
  }
  const base: V3[] = [[L, -0.72, z0], [-L, -0.72, z0]];
  poly3(c, cam, [...top, ...base], rgba(WHITE, 0.16 * a));
  line3(c, cam, top, WHITE, a, 2.2);
}

export const s09: SceneDef = {
  id: 's09',
  key: 16.6,
  paint: ({ c, t, D }) => {
    const split = ease(sstep(cue('four dimensions') - 0.6, cue('four dimensions') + 0.6, t));
    // ---- left: the 2D toy
    const camA = orbit([0, 0, -0.4 * split], lerp(-24, -32, t / D), 16, lerp(5.6, 9.6, split), 30, { cx: lerp(960, 500, split), cy: lerp(560, 600, split) });
    const outline = ease(clamp((t - 0.1) / 1.2));
    const flat: V3[] = [[-L, 0, 0], [0, L, 0], [L, 0, 0], [0, -L, 0], [-L, 0, 0]];
    const per = outline * 4;
    const seg: V3[] = [flat[0]];
    for (let i = 0; i < 4; i++) {
      const k = clamp(per - i);
      if (k <= 0) break;
      const a = flat[i], b = flat[i + 1];
      seg.push([lerp(a[0], b[0], k), lerp(a[1], b[1], k), 0]);
    }
    line3(c, camA, seg, WHITE, 0.85, 1.8);
    line3(c, camA, [[-L, 0, 0], [L, 0, 0]], WHITE, 0.3 * outline, 1.2, [5, 7]);
    // one state at a time: n ticks up, the bump below never changes
    const t1 = cue('two-dimensional toy') + 0.2, t2 = cue('can\'t feel waves');
    const tInf = cue('four dimensions') + 0.3;
    const raw = (tt: number) => (tt < t2 ? 1 : 1 + Math.pow((tt - t2) / 0.85, 1.45));
    // once the label reads infinity, the helix keeps winding, but slowly, so it stays a readable spring
    const nEff = t < tInf ? raw(t) : raw(tInf) + (t - tInf) * 0.5;
    const n = Math.floor(nEff);
    // the helix keeps a whole number of turns and twists quickly to the next one
    const nShape = n + ease(clamp((nEff - n - 0.7) / 0.3));
    const hgrow = clamp((t - t1) / 1.4);
    const same = sstep(cue('same readings') - 0.4, cue('same readings') + 0.3, t) * (1 - sstep(cue('same readings') + 1.2, cue('same readings') + 2, t));
    if (hgrow > 0) {
      bump(c, camA, 0, clamp(hgrow * 2) * (0.85 + 0.15 * same));
      helix(c, camA, nShape, 0, 1, 2.6, n === 1 && t < t2 ? hgrow : 1);
      const q = camA.project([-L, -0.72, 0]);
      const lab = t < tInf ? `n = ${n}` : 'n → ∞';
      number(c, lab, q[0] - 10, q[1] + 70, { size: 48, c: GOLD, align: 'left', italic: true, a: clamp(hgrow * 3) });
    }

    // ---- right: the 4D diamond
    if (split <= 0) return;
    const camB = orbit([0, 0, 0], lerp(28, 44, clamp((t - 8) / 10)), 17, 6.9, 30, { cx: 1370, cy: 560 });
    const waves = sstep(cue('slow the clock') - 0.6, cue('slow the clock') + 0.4, t);
    const limit = sstep(cue('limit on the clock') - 0.3, cue('limit on the clock') + 0.4, t);
    const RMAX = 1.25;
    // the corner tries to grow, and stops at the dashed limit
    const tryG = clamp((t - (cue('four dimensions') + 0.3)) / (cue('fits inside') - cue('four dimensions')));
    const want = lerp(0.78, 1.55, ease(tryG)) + 0.05 * Math.sin(t * 5) * tryG;
    const R = limit > 0 ? Math.min(want, lerp(want, RMAX, limit)) : want;
    const hit = sstep(RMAX - 0.02, RMAX, R) * limit;
    c.globalAlpha = split;
    diamond(c, camB, {
      R,
      n: 30,
      caps: 1,
      ring: 1,
      ringCol: GOLD,
      ringW: 3.4,
      upA: 0.55,
      inside: () => {
        for (let i = 0; i < 30; i++) {
          const phi = phiOf(i, 30);
          if (frontFacing(camB, { R }, phi)) continue;
          strands(c, camB, { R }, phi, { s0: 0.15, s1: 0.97, amp: 0.05, waves: 4.5, phase: i - t * 2.6, a: 0.3 * waves, w: 1.1 });
        }
      },
    });
    for (let i = 0; i < 30; i++) {
      const phi = phiOf(i, 30);
      if (!frontFacing(camB, { R }, phi)) continue;
      strands(c, camB, { R }, phi, { s0: 0.15, s1: 0.97, amp: 0.05, waves: 4.5, phase: i - t * 2.6, a: 0.8 * waves, w: 1.2 });
    }
    // the limit set by the clock: a dashed diamond of the largest allowed size
    if (limit > 0) {
      const ring = circlePts([0, 0, 0], RMAX, 160);
      line3(c, camB, ring, WHITE, 0.85 * limit, 1.8, [8, 9]);
      // silhouette of the largest diamond the clock allows
      const sil = (sx: number): V3 => [sx * RMAX * camB.r[0], 0, sx * RMAX * camB.r[2]];
      for (const sx of [-1, 1]) line3(c, camB, [[0, -RMAX, 0], sil(sx), [0, RMAX, 0]], WHITE, 0.6 * limit, 1.5, [8, 9]);
      void hit;
    }
    // allowed corner areas: rings in equal steps of area, inside the limit; then no more fit
    const fin = clamp((t - (cue('argues') - 0.2)) / (cue('finitely many states') - cue('argues')));
    if (fin > 0) {
      const J = 8;
      for (let j = 1; j <= J; j++) {
        const k = clamp(fin * (J + 1) - j + 1);
        if (k <= 0) continue;
        const r = RMAX * Math.sqrt(j / J);
        line3(c, camB, circlePts([0, 0, 0], r * lerp(0.6, 1, ease(k)), 120), GOLD, 0.8 * k, 1.8);
      }
    }
    c.globalAlpha = 1;
  },
};
