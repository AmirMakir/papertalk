// 5. WHAT IS LEFT. The diamond's inside is full of geometry (a lattice of points). Solving the constraints on the
// cones exactly, the inside is fixed by data on the cone: the points flow onto it and vanish. What is left: two
// strands along each ray (the two polarizations, Section 3.2) and the corner, its area (A = 4 pi b^2 with b = 1 in
// these units) and where it sits (a small frame at its centre, the edge modes).
import { GOLD, SceneDef, V3, WHITE, clamp, dot3, ease, hash1, lerp, line3, mix3, orbit, sstep, text } from 'papertalk/kit/3d';
import { cuesOf } from '../timing';
import { diamond, frontFacing, phiOf, strands } from './common';

const cue = cuesOf('s05');
const N = 30;

// the lattice inside the diamond
const LATTICE: { p: V3; q: V3; h: number }[] = (() => {
  const out: { p: V3; q: V3; h: number }[] = [];
  const st = 0.19;
  for (let x = -1; x <= 1.001; x += st)
    for (let y = -1; y <= 1.001; y += st)
      for (let z = -1; z <= 1.001; z += st) {
        const r = Math.hypot(x, z);
        if (r + Math.abs(y) > 0.9) continue;
        // where it lands on the lower cone: along the ray direction (outward and down, then onto y = -1 + r)
        const phi = Math.atan2(z, x);
        const s = clamp((r + (y + 1)) / 2, 0.15, 0.98);
        const q: V3 = [s * Math.cos(phi), -1 + s, s * Math.sin(phi)];
        out.push({ p: [x, y, z], q, h: hash1(out.length * 13 + 7) });
      }
  return out;
})();

export const s05: SceneDef = {
  id: 's05',
  key: 11.9,
  paint: ({ c, t, D }) => {
    const x = t / D;
    const cam = orbit([0, -0.05, 0], lerp(38, 72, ease(x)), lerp(17, 21, x), 5.4, 30);
    const flow = sstep(cue('exactly') - 0.2, cue('very little is left') - 0.4, t);
    const gone = sstep(cue('very little is left') - 0.6, cue('very little is left') + 0.6, t);
    const pol = sstep(cue('two kinds of gravitational wave') - 0.4, cue('two kinds of gravitational wave') + 0.6, t);
    const each = sstep(cue('each ray') - 0.4, cue('each ray') + 1.0, t);
    const corner = sstep(cue('few numbers at the corner') - 0.3, cue('few numbers at the corner') + 0.5, t);
    const area = sstep(cue('its area') - 0.2, cue('its area') + 0.4, t);
    const sits = sstep(cue('where it sits') - 0.2, cue('where it sits') + 0.4, t);

    const drawStrands = (front: boolean) => {
      if (pol <= 0) return;
      for (let i = 0; i < N; i++) {
        const phi = phiOf(i, N);
        if (frontFacing(cam, {}, phi) !== front) continue;
        // first one ray shows its two strands, then every ray
        const show = i === 3 ? pol : clamp(each * (N + 4) / N - (i / N) * 0.9) * pol;
        if (show <= 0) continue;
        const a = (front ? 0.95 : 0.3) * show;
        strands(c, cam, {}, phi, { s0: 0.15, s1: 0.98, amp: 0.05, waves: 4.5, phase: i * 1.3 - t * 2.4, a, w: 1.3 });
      }
    };
    const inside = () => {
      if (gone >= 1) return;
      for (const L of LATTICE) {
        const k = ease(clamp(flow * 1.4 - L.h * 0.4));
        const p = mix3(L.p, L.q, k);
        dot3(c, cam, p, 2.6, WHITE, (0.95 - 0.3 * k) * (1 - gone) * (0.65 + 0.35 * L.h));
      }
      drawStrands(false);
    };
    diamond(c, cam, {
      n: N,
      caps: 1,
      ring: lerp(0.5, 1, corner),
      ringCol: corner > 0 ? GOLD : WHITE,
      ringW: lerp(2, 3.6, corner),
      lowA: lerp(1, 0.55, gone),
      upA: lerp(1, 0.18, gone),
      surf: lerp(0.45, 0.5, gone),
      inside,
    });
    if (gone >= 1) drawStrands(false);
    drawStrands(true);

    // the corner's numbers: its area, and where it sits
    if (area > 0) {
      // just right of the ring's rightmost point on screen
      let best = cam.project([1, 0, 0]);
      for (let i = 0; i < 72; i++) {
        const q = cam.project([Math.cos((i * Math.PI) / 36), 0, Math.sin((i * Math.PI) / 36)]);
        if (q[0] > best[0]) best = q;
      }
      text(c, 'area', best[0] + 34, best[1] + 18, { size: 54, c: GOLD, a: area, align: 'left', italic: true });
    }
    if (sits > 0) {
      const o: V3 = [0, 0, 0];
      const wob = 0.12 * Math.sin(t * 2.1);
      const ax: V3[] = [
        [0.42 * Math.cos(wob), 0.42 * Math.sin(wob) * 0.3, 0.42 * Math.sin(wob)],
        [-0.42 * Math.sin(wob), 0.05, 0.42 * Math.cos(wob)],
        [0.03 * Math.sin(t * 1.7), 0.5, 0],
      ];
      for (const a of ax) {
        const e: V3 = [o[0] + a[0] * sits, o[1] + a[1] * sits, o[2] + a[2] * sits];
        line3(c, cam, [o, e], GOLD, sits, 2.6);
        dot3(c, cam, e, 3.4, GOLD, sits);
      }
      dot3(c, cam, o, 5, GOLD, sits);
    }
  },
};
