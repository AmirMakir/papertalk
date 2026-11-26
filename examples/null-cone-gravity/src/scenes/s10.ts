// 10. BLACK HOLE ENTROPY. The corner put on a black hole: a marginally trapped sphere, where outgoing light
// stops spreading (Theta_l = 0, eq. 5.51) while ingoing light still converges. The corner becomes the horizon
// of a ray-traced Schwarzschild black hole. Then: area / 4 (eq. 5.50) and the log coefficient at fixed mass, 106/45
// (eq. 5.69), which the paper says matches Sen [34]. The black hole is the engine's blackHole() shader.
import { Ctx, GOLD, SceneDef, V3, WHITE, blackHole, clamp, ease, lerp, line3, orbit, rgba, sstep, text } from 'papertalk/kit/3d';
import { cuesOf } from '../timing';
import { diamond, frontFacing, phiOf } from './common';

const cue = cuesOf('s10');
const SHIFT = -190; // the black hole sits left of centre; the numbers go on the right

function fraction(c: Ctx, top: string, bot: string, x: number, y: number, size: number, col: typeof WHITE, a: number, italicTop = false) {
  if (a <= 0) return;
  text(c, top, x, y - size * 0.22, { size, c: col, a, italic: italicTop });
  c.font = `500 ${size}px serif`;
  const w = Math.max(size * 1.6, size * 0.62 * Math.max(top.length, bot.length));
  c.fillStyle = rgba(col, a);
  c.fillRect(x - w / 2, y, w, Math.max(2, size * 0.05));
  text(c, bot, x, y + size * 0.95, { size, c: col, a });
}

export const s10: SceneDef = {
  id: 's10',
  key: 14.2,
  usesGL: true,
  paint: ({ c, t, D, gl }) => {
    const toBH = sstep(cue('count its states') - 1.2, cue('count its states') + 0.2, t);
    // ---- the black hole (WebGL, under the 2D canvas)
    if (gl) blackHole(gl, { t, az: 0.35 + t * 0.03, el: 0.13, dist: lerp(27, 23.5, ease(clamp((t - 3) / (D - 3)))), fade: ease(toBH), shift: SHIFT });
    // ---- the marginally trapped corner (2D canvas, on black until the black hole comes up)
    if (toBH < 1) {
      c.fillStyle = rgba([0, 0, 0], 1 - toBH);
      c.fillRect(0, 0, 1920, 1080);
      const e0 = ease(clamp(t / 1.6));
      const cx = lerp(1370, lerp(960, 960 + SHIFT, ease(toBH)), e0);
      const cam = orbit([0, lerp(0, 0.15, e0), 0], lerp(44, 30 + 2 * t, e0), lerp(17, lerp(18, 8, ease(toBH)), e0), lerp(6.9 / 1.25, lerp(6.4, 5.0, ease(toBH)), e0), 30, { cx });
      const stop = sstep(cue('outgoing light stops spreading') - 0.2, cue('outgoing light stops spreading') + 0.9, t);
      const outA = sstep(cue('sphere') - 0.6, cue('sphere'), t);
      const a2d = 1 - toBH;
      const N = 32;
      const drawOut = (front: boolean) => {
        if (outA <= 0) return;
        for (let i = 0; i < N; i++) {
          const phi = phiOf(i, N);
          if (frontFacing(cam, {}, phi) !== front) continue;
          // outgoing light leaving the corner: spreading (45 degrees out) -> straight up (no spreading)
          const k = 1 - stop;
          const p0: V3 = [Math.cos(phi), 0, Math.sin(phi)];
          const L = 0.95 * outA;
          const p1: V3 = [p0[0] + k * L * Math.cos(phi), L, p0[2] + k * L * Math.sin(phi)];
          line3(c, cam, [p0, p1], GOLD, (front ? 0.95 : 0.4) * a2d, 2);
        }
      };
      diamond(c, cam, { n: N, caps: 1, ring: 1, ringW: 3.8, alpha: a2d, upA: 0.75, lowA: 0.5, inside: () => drawOut(false) });
      drawOut(true);
    }
    // ---- the numbers
    const area = sstep(cue('area over four') - 0.2, cue('area over four') + 0.4, t);
    const log = sstep(cue('106 over 45') - 0.25, cue('106 over 45') + 0.35, t);
    const sen = sstep(cue('Ashoke Sen') - 0.2, cue('Ashoke Sen') + 0.4, t);
    fraction(c, 'area', '4', 1600, 300, 70, WHITE, area, true);
    fraction(c, '106', '45', 1600, 800, 76, GOLD, log);
    text(c, 'Ashoke Sen', 1600, 990, { size: 40, a: sen * 0.9, italic: true });
  },
};
