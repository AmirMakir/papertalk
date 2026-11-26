// 6. QUANTIZE. One ray's canonical pair is lifted out beside the cone and gets a Gaussian wavefunction (eq. 4.7):
// drawn as the bell |psi(q)|^2 over a q axis. Its excitations are gravitons: gold bumps that run up the
// rays (Figs. 15-16). What comes out is an ordinary quantum system: discrete states, counted one by one.
import { Camera, Ctx, GOLD, SceneDef, V3, WHITE, add, clamp, dot3, ease, gauss, hash1, lerp, line3, mul, orbit, poly3, rgba, sstep, text } from 'papertalk/kit/3d';
import { cuesOf } from '../timing';
import { diamond, frontFacing, phiOf, rayFrame, strands } from './common';

const cue = cuesOf('s06');
const N = 30;
const PICK = 4; // the ray whose pair we lift out
const PICK_S = 0.55;

/** |psi(q)|^2 for the Gaussian of eq. (4.7): a bell of width dq about q0, over a q axis */
function bell1D(c: Ctx, cam: Camera, h: number, a: number) {
  if (a <= 0.003) return;
  const E = 2.6, dq = 0.55;
  line3(c, cam, [[-E, 0, 0], [E, 0, 0]], WHITE, 0.8 * a, 1.8);
  for (let k = -4; k <= 4; k++) line3(c, cam, [[k * 0.6, 0, 0], [k * 0.6, -0.09, 0]], WHITE, 0.5 * a, 1.4);
  if (h <= 0.001) return;
  const pts: V3[] = [];
  for (let i = 0; i <= 160; i++) {
    const q = lerp(-E, E, i / 160);
    pts.push([q, h * Math.exp(-(q * q) / (2 * dq * dq)), 0]);
  }
  poly3(c, cam, [...pts, [E, 0, 0], [-E, 0, 0]], rgba(WHITE, 0.1 * a));
  line3(c, cam, pts, WHITE, a, 2.8);
}

export const s06: SceneDef = {
  id: 's06',
  key: 6.4,
  paint: ({ c, t }) => {
    const split = ease(sstep(cue('every pair of variables') - 0.5, cue('every pair of variables') + 0.6, t));
    // starts on scene 5's last camera, so the diamond carries across the cut
    const e0 = ease(clamp(t / 1.5));
    const camA = orbit([0, lerp(-0.05, -0.2, e0), 0], lerp(72, 84, clamp(t / 12)), lerp(21, 22, e0), lerp(lerp(5.4, 5.6, e0), 6.8, split), 30, { cx: lerp(960, 560, split) });
    const bell = sstep(cue('bell curve') - 0.6, cue('bell curve') + 0.5, t);
    const grav = clamp((t - (cue('ripples are gravitons') - 0.3)) / 5.2);
    const ladder = sstep(cue('ordinary quantum system') + 0.2, cue('ordinary quantum system') + 1.2, t);
    const count = clamp((t - (cue('count states') - 0.3)) / 2.6);
    const pickHi = sstep(0.6, 1.6, t) * (1 - sstep(cue('ordinary quantum system'), cue('ordinary quantum system') + 0.8, t));

    const drawFor = (front: boolean) => {
      for (let i = 0; i < N; i++) {
        const phi = phiOf(i, N);
        if (frontFacing(camA, {}, phi) !== front) continue;
        const fa = front ? 1 : 0.28;
        const hi = i === PICK ? pickHi : 0;
        strands(c, camA, {}, phi, { s0: 0.15, s1: 0.98, amp: 0.045, waves: 4.5, phase: i * 1.3 - t * 2.4, a: (0.5 + 0.5 * hi) * fa, w: 1.2 + hi });
        // gravitons: gold bumps running up the rays
        if (grav > 0 && hash1(i * 17) < 0.6) {
          const t0 = hash1(i * 29) * 0.55;
          const g = clamp((grav - t0) / 0.42);
          if (g > 0 && g < 1) {
            const sc = lerp(0.18, 1.0, g);
            const pts: V3[] = [];
            for (let m = 0; m <= 50; m++) {
              const s = sc + lerp(-0.12, 0.12, m / 50);
              if (s < 0.14 || s > 0.995) continue;
              const { p, nrm } = rayFrame({}, phi, s);
              const env = gauss(s, sc, 0.045);
              pts.push(add(p, mul(nrm, -0.1 * env * Math.sin(((s - sc) / 0.12) * 9))));
            }
            const ga = fa * Math.min(1, g * 6, (1 - g) * 6);
            line3(c, camA, pts, GOLD, ga, 2.8);
            dot3(c, camA, rayFrame({}, phi, sc).p, 3.4, GOLD, ga * 0.9);
          }
        }
      }
    };
    diamond(c, camA, { n: N, caps: 1, ring: 0.6, ringCol: WHITE, ringW: 2, upA: 0.2, lowA: 0.55, surf: 0.5, inside: () => drawFor(false) });
    drawFor(true);

    // the lifted pair and its bell
    if (split > 0.01) {
      const camB = orbit([0, 0.9, 0], lerp(-20, -10, clamp(t / 12)), 9, 10.2, 30, { cx: lerp(1640, 1300, split), cy: 560 });
      c.globalAlpha = split;
      // a thin dashed thread from the ray to its axis
      const from = camA.project(rayFrame({}, phiOf(PICK, N), PICK_S).p);
      const to = camB.project([-2.6, 0, 0]);
      c.strokeStyle = rgba(WHITE, 0.45 * (1 - ladder));
      c.lineWidth = 1.4;
      c.setLineDash([5, 7]);
      c.beginPath();
      c.moveTo(from[0], from[1]);
      c.lineTo(to[0], to[1]);
      c.stroke();
      c.setLineDash([]);
      dot3(c, camA, rayFrame({}, phiOf(PICK, N), PICK_S).p, 5, WHITE, 1 - ladder);
      bell1D(c, camB, 2.3 * ease(bell), 1 - ladder);
      const qa = camB.project([2.6, 0, 0]);
      text(c, 'q', qa[0] + 30, qa[1] + 14, { size: 48, italic: true, a: 0.9 * (1 - ladder) });
      c.globalAlpha = 1;
    }
    // an ordinary quantum system: a ladder of discrete states, counted one by one
    if (ladder > 0) {
      const camL = orbit([0, 0.0, 0], -8, 8, 9.5, 30, { cx: 1380 });
      const L = 11;
      for (let j = 0; j < L; j++) {
        const y = -1.7 + j * 0.34;
        const lit = clamp(count * (L + 1) - j);
        const w = 1.2;
        const a = ladder * clamp(ladder * (L + 2) - j);
        line3(c, camL, [[-w, y, 0], [w, y, 0]], lit > 0 ? GOLD : WHITE, a * (lit > 0 ? 1 : 0.55), lit > 0 ? 3 : 1.6);
        if (lit > 0) dot3(c, camL, [-w - 0.25, y, 0], 5 * Math.min(1, lit * 2), GOLD, a);
      }
    }
  },
};
