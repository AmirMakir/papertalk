// The causal diamond and the things drawn on its light rays: the one big object of this film.
import { Camera, Ctx, GOLD, RGB, TAU, V3, WHITE, add, circlePts, clamp, dot, dot3, line3, mul, norm, poly3, rgba, sub } from 'papertalk/kit/3d';

export type DiamondOpts = {
  center?: V3;
  /** corner radius = half height */
  R?: number;
  n?: number;
  /** growth of the lower (future) cone from its tip, 0..1 */
  low?: number;
  /** growth of the upper (past) cone from its tip, 0..1 */
  up?: number;
  /** ray-by-ray build: fraction of generators present (1 = all) */
  lowRays?: number;
  upRays?: number;
  /** alpha of rays, per cone */
  lowA?: number;
  upA?: number;
  /** the corner ring, 0..1 */
  ring?: number;
  ringCol?: RGB;
  ringW?: number;
  /** how much of the ring is drawn, going round from phi0 */
  ringFrac?: number;
  /** caps: 0 none, 1 tips cut off */
  caps?: number;
  eps?: number;
  /** surface sheen multiplier */
  surf?: number;
  /** overall alpha */
  alpha?: number;
  /** light fronts while a cone grows */
  fronts?: boolean;
  /** first generator angle */
  phi0?: number;
  /** extra drawing between the back half and the front half (things inside the diamond) */
  inside?: () => void;
  /** per-generator alpha multiplier for the lower cone */
  rayMul?: (i: number, phi: number) => number;
  lineW?: number;
};

/** generator point on the lower cone: s=0 tip, s=1 corner */
export function lowPt(o: { center?: V3; R?: number }, phi: number, s: number): V3 {
  const C = o.center ?? [0, 0, 0], R = o.R ?? 1;
  return [C[0] + R * s * Math.cos(phi), C[1] - R + R * s, C[2] + R * s * Math.sin(phi)];
}
export function upPt(o: { center?: V3; R?: number }, phi: number, s: number): V3 {
  const C = o.center ?? [0, 0, 0], R = o.R ?? 1;
  return [C[0] + R * s * Math.cos(phi), C[1] + R - R * s, C[2] + R * s * Math.sin(phi)];
}

const rayProg = (frac: number, n: number, i: number, K = 4) => (frac >= 1 ? 1 : clamp((frac * (n + K) - i) / K));

/**
 * The causal diamond (Fig. 7): the future light cone of the past tip (below) meets the past light cone of the
 * future tip (above) along the corner. Drawn in three passes (back, inside, front): the double cone is convex,
 * so anything facing away from the camera is behind anything facing it.
 */
export function diamond(c: Ctx, cam: Camera, o: DiamondOpts = {}) {
  const C = o.center ?? [0, 0, 0];
  const R = o.R ?? 1;
  const n = o.n ?? 32;
  const low = o.low ?? 1, up = o.up ?? 1;
  const lowRays = o.lowRays ?? 1, upRays = o.upRays ?? 1;
  const A = o.alpha ?? 1;
  const lowA = (o.lowA ?? 1) * A, upA = (o.upA ?? 1) * A;
  const caps = o.caps ?? 0, eps = o.eps ?? 0.13;
  const surf = (o.surf ?? 1) * A;
  const phi0 = o.phi0 ?? 0.11;
  const lw = o.lineW ?? 1.6;
  const ringA = (o.ring ?? 0) * A;
  const ringCol = o.ringCol ?? GOLD;
  const o2 = { center: C, R };
  const eye = cam.eye;
  const facing = (p: V3, nrm: V3) => dot(nrm, norm(sub(eye, p)));
  const nLow = (phi: number): V3 => norm([Math.cos(phi), -1, Math.sin(phi)]);
  const nUp = (phi: number): V3 => norm([Math.cos(phi), 1, Math.sin(phi)]);
  const phis = Array.from({ length: n }, (_, i) => phi0 + (i * TAU) / n);

  const pass = (front: boolean) => {
    // surfaces: quads between neighbouring generators
    const rows = 7;
    for (const cone of [0, 1] as const) {
      const g = cone === 0 ? low : up;
      const fr = cone === 0 ? lowRays : upRays;
      const ca = cone === 0 ? lowA : upA;
      if (g <= 0.001 || ca <= 0.003 || surf <= 0.003) continue;
      const s0 = caps * eps;
      for (let i = 0; i < n; i++) {
        const pa = phis[i], pb = pa + TAU / n;
        const pr = Math.min(rayProg(fr, n, i), rayProg(fr, n, Math.min(n - 1, i + 1)));
        if (pr <= 0.001) continue;
        const pm = (pa + pb) / 2;
        const top = Math.min(g, pr);
        for (let r = 0; r < rows; r++) {
          const sa = s0 + ((top - s0) * r) / rows, sb = s0 + ((top - s0) * (r + 1)) / rows;
          if (sb <= sa) continue;
          const P = cone === 0 ? lowPt : upPt;
          const mid = P(o2, pm, (sa + sb) / 2);
          const f = facing(mid, cone === 0 ? nLow(pm) : nUp(pm));
          if (f > 0 !== front) continue;
          // light from the upper left, in front of the camera
          const L = norm(add(mul(norm(sub(eye, mid)), 0.6), [-0.55, 0.6, 0]));
          const lam = Math.max(0, dot(cone === 0 ? nLow(pm) : nUp(pm), L));
          const k = front ? 0.03 + 0.2 * lam * lam : 0.025;
          const col: RGB = [WHITE[0] * k * 2.4, WHITE[1] * k * 2.4, WHITE[2] * k * 2.4];
          poly3(c, cam, [P(o2, pa, sa), P(o2, pb, sa), P(o2, pb, sb), P(o2, pa, sb)], rgba(col, (front ? 0.4 : 0.28) * surf * ca));
        }
      }
    }
    // generators
    for (const cone of [0, 1] as const) {
      const g = cone === 0 ? low : up;
      const fr = cone === 0 ? lowRays : upRays;
      const ca = cone === 0 ? lowA : upA;
      if (g <= 0.001 || ca <= 0.003) continue;
      const P = cone === 0 ? lowPt : upPt;
      for (let i = 0; i < n; i++) {
        const phi = phis[i];
        const pr = rayProg(fr, n, i);
        if (pr <= 0.001) continue;
        const top = Math.min(g, pr);
        const mid = P(o2, phi, Math.max(0.3, top * 0.7));
        const f = facing(mid, cone === 0 ? nLow(phi) : nUp(phi));
        if (f > 0 !== front) continue;
        const mulA = cone === 0 && o.rayMul ? o.rayMul(i, phi) : 1;
        const a = ca * mulA * (front ? 0.92 : 0.34);
        // the tip piece, which the cap snips off
        // near the tip the rays crowd together: thin them out there
        if (caps < 1) {
          const tipA = a * (1 - caps);
          line3(c, cam, [P(o2, phi, 0), P(o2, phi, Math.min(top, eps * 0.5))], WHITE, tipA * 0.35, lw * 0.8);
          if (top > eps * 0.5) line3(c, cam, [P(o2, phi, eps * 0.5), P(o2, phi, Math.min(top, eps))], WHITE, tipA * 0.65, lw * 0.9);
        }
        if (top > eps) {
          const sMid = Math.min(top, 0.32);
          if (sMid > eps) line3(c, cam, [P(o2, phi, eps), P(o2, phi, sMid)], WHITE, a * 0.8, lw);
          if (top > sMid) line3(c, cam, [P(o2, phi, sMid), P(o2, phi, top)], WHITE, a, lw);
        }
      }
      // light front while growing
      if ((o.fronts ?? true) && g > 0.001 && g < 0.999 && fr >= 1) {
        const y = cone === 0 ? C[1] - R + R * g : C[1] + R - R * g;
        const ring = circlePts([C[0], y, C[2]], R * g, 120);
        const fa = ca * (1 - clamp((g - 0.9) / 0.1)) * 0.95;
        // split front/back halves by the horizontal outward normal
        const seg: V3[] = [];
        const flush = () => {
          if (seg.length > 1) line3(c, cam, seg, WHITE, fa * (front ? 1 : 0.35), front ? 2.2 : 1.4);
          seg.length = 0;
        };
        for (const p of ring) {
          const nr: V3 = norm([p[0] - C[0], 0, p[2] - C[2]]);
          const isF = facing(p, nr) > 0;
          if (isF === front) seg.push(p);
          else flush();
        }
        flush();
      }
    }
    // caps
    if (caps > 0.001) {
      for (const cone of [0, 1] as const) {
        const g = cone === 0 ? low : up;
        if (g < eps) continue;
        const y = cone === 0 ? C[1] - R + R * eps : C[1] + R - R * eps;
        const cp = circlePts([C[0], y, C[2]], R * eps, 48);
        if (front) {
          poly3(c, cam, cp, rgba(WHITE, 0.09 * caps * A));
          line3(c, cam, cp, WHITE, 0.95 * caps * A * (cone === 0 ? lowA : upA) / Math.max(1e-3, A), 1.6);
        }
      }
    }
    // the corner
    if (ringA > 0.003) {
      const rf = o.ringFrac ?? 1;
      const ring = circlePts([C[0], C[1], C[2]], R, Math.max(2, Math.round(160 * rf)), phi0, phi0 + TAU * rf);
      const seg: V3[] = [];
      const flush = () => {
        if (seg.length > 1) line3(c, cam, seg, ringCol, ringA * (front ? 1 : 0.5), front ? o.ringW ?? 3.2 : (o.ringW ?? 3.2) * 0.6);
        seg.length = 0;
      };
      for (const p of ring) {
        const nr: V3 = norm([p[0] - C[0], 0, p[2] - C[2]]);
        const isF = facing(p, nr) > 0;
        if (isF === front) seg.push(p);
        else flush();
      }
      flush();
    }
  };
  pass(false);
  o.inside?.();
  pass(true);
}

/** the tips, as small points */
export function tips(c: Ctx, cam: Camera, o: { center?: V3; R?: number }, aLow: number, aUp: number, r = 4) {
  const C = o.center ?? [0, 0, 0], R = o.R ?? 1;
  dot3(c, cam, [C[0], C[1] - R, C[2]], r, WHITE, aLow);
  dot3(c, cam, [C[0], C[1] + R, C[2]], r, WHITE, aUp);
}

/** a point on a cone ray plus a local frame: t along the ray, b around the cone, nrm out of the surface */
export function rayFrame(o: { center?: V3; R?: number }, phi: number, s: number, lower = true) {
  const p = lower ? lowPt(o, phi, s) : upPt(o, phi, s);
  const t: V3 = norm(lower ? [Math.cos(phi), 1, Math.sin(phi)] : [Math.cos(phi), -1, Math.sin(phi)]);
  const b: V3 = [-Math.sin(phi), 0, Math.cos(phi)];
  const nrm: V3 = norm(lower ? [Math.cos(phi), -1, Math.sin(phi)] : [Math.cos(phi), 1, Math.sin(phi)]);
  return { p, t, b, nrm };
}

/** the two polarizations along one ray: a strand waving in the surface and one waving out of it */
export function strands(c: Ctx, cam: Camera, o: { center?: V3; R?: number }, phi: number, opts: { s0: number; s1: number; amp: number; waves: number; phase: number; a: number; w?: number; col?: RGB; which?: 0 | 1 | 2 }) {
  const { s0, s1, amp, waves, phase, a } = opts;
  const N = 70;
  const A: V3[] = [], B: V3[] = [];
  for (let i = 0; i <= N; i++) {
    const s = s0 + ((s1 - s0) * i) / N;
    const { p, b, nrm } = rayFrame(o, phi, s);
    const env = Math.sin((Math.PI * i) / N);
    const R = o.R ?? 1;
    const k = amp * R * env * Math.max(0.25, s);
    A.push(add(p, mul(b, k * Math.sin(TAU * waves * (i / N) + phase))));
    B.push(add(p, mul(nrm, k * Math.sin(TAU * waves * (i / N) + phase + 1.7))));
  }
  const col = opts.col ?? WHITE;
  if ((opts.which ?? 2) !== 1) line3(c, cam, A, col, a, opts.w ?? 1.4);
  if ((opts.which ?? 2) !== 0) line3(c, cam, B, col, a * 0.8, opts.w ?? 1.4);
}

/** does the cone surface at this generator face the camera? */
export function frontFacing(cam: Camera, o: { center?: V3; R?: number }, phi: number, lower = true) {
  const p = lower ? lowPt(o, phi, 0.6) : upPt(o, phi, 0.6);
  const nrm: V3 = norm(lower ? [Math.cos(phi), -1, Math.sin(phi)] : [Math.cos(phi), 1, Math.sin(phi)]);
  return dot(nrm, norm(sub(cam.eye, p))) > 0;
}
export const PHI0 = 0.11;
export const phiOf = (i: number, n: number, phi0 = PHI0) => phi0 + (i * TAU) / n;
