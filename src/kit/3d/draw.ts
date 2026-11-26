// Drawing on a 2D canvas: the house colours, 3D lines and shapes through a Camera, a depth-sorted layer,
// 2D lines, text, numbers that don't jitter, and film grain.
//
// Two ways to draw 3D:
//   - straight onto the canvas (line3, poly3, dot3): you choose the order. For a convex object, draw the half
//     that faces away first, then what is inside, then the half that faces you (see the example's diamond).
//   - through a Layer3D: add lines, polygons, dots and custom marks, then flush(); it sorts them back to front.
//
// Every 3D stroke is drawn 1.15 × the width asked, and never thinner than 1.5 px (white) or 2.2 px (gold and other
// colours): thinner lines fall apart in X's 2 Mbit/s re-encode, and thin gold loses its colour first.
import { Camera, H, W } from './cam';
import { FONT } from './fonts';
import { TAU, V3, clamp, rng } from './math';

export type Ctx = CanvasRenderingContext2D;
export type RGB = [number, number, number];

// The look: pure black, warm white, one gold accent. No blue, no glow.
export const WHITE: RGB = [242, 237, 228]; // #F2EDE4
export const GOLD: RGB = [212, 168, 75]; // #D4A84B
export const BLACK: RGB = [0, 0, 0];
export const rgba = (c: RGB, a = 1) => `rgba(${c[0]},${c[1]},${c[2]},${clamp(a)})`;
export const mixc = (a: RGB, b: RGB, t: number): RGB => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];

// ---- line widths that survive the re-encode
export const FLOOR_WHITE = 1.5;
export const FLOOR_GOLD = 2.2;
export const LINE_GAIN = 1.15;
/** a coloured stroke (gold, or anything with real chroma) gets the higher floor */
const coloured = (c: RGB) => c === GOLD || Math.max(c[0], c[1], c[2]) - Math.min(c[0], c[1], c[2]) > 48;
/** the width a 3D stroke is drawn at */
export const lineWidth = (c: RGB, w: number) => Math.max(coloured(c) ? FLOOR_GOLD : FLOOR_WHITE, w * LINE_GAIN);

// ---- 3D straight onto the canvas

/** project and stroke a 3D polyline; points behind the camera break the line */
export function line3(c: Ctx, cam: Camera, pts: V3[], col: RGB, a: number, w: number, dash?: number[]) {
  if (a <= 0.003 || pts.length < 2) return;
  c.strokeStyle = rgba(col, a);
  c.lineWidth = lineWidth(col, w);
  c.lineCap = 'round';
  c.lineJoin = 'round';
  c.setLineDash(dash ?? []);
  c.beginPath();
  let started = false;
  for (const p of pts) {
    const q = cam.project(p);
    if (q[2] <= 0.06) {
      started = false;
      continue;
    }
    if (!started) c.moveTo(q[0], q[1]), (started = true);
    else c.lineTo(q[0], q[1]);
  }
  c.stroke();
  c.setLineDash([]);
}
/** fill a 3D polygon (a CSS colour string, usually rgba(...)) */
export function poly3(c: Ctx, cam: Camera, pts: V3[], fill: string) {
  c.beginPath();
  pts.forEach((p, i) => {
    const q = cam.project(p);
    if (i === 0) c.moveTo(q[0], q[1]);
    else c.lineTo(q[0], q[1]);
  });
  c.closePath();
  c.fillStyle = fill;
  c.fill();
}
/** a round point of fixed screen radius at a 3D position */
export function dot3(c: Ctx, cam: Camera, p: V3, r: number, col: RGB, a = 1) {
  const q = cam.project(p);
  if (q[2] <= 0.06 || a <= 0.003) return;
  c.beginPath();
  c.arc(q[0], q[1], r, 0, TAU);
  c.fillStyle = rgba(col, a);
  c.fill();
}
/** points on a horizontal circle (in the xz plane at the centre's height) */
export function circlePts(center: V3, R: number, n = 96, a0 = 0, a1 = TAU): V3[] {
  const out: V3[] = [];
  for (let i = 0; i <= n; i++) {
    const a = a0 + ((a1 - a0) * i) / n;
    out.push([center[0] + R * Math.cos(a), center[1], center[2] + R * Math.sin(a)]);
  }
  return out;
}

// ---- 3D through a depth-sorted layer

export type Stroke = { c?: RGB; a?: number; w?: number; dash?: number[]; cap?: CanvasLineCap };

type Item =
  | { k: 'path'; z: number; pts: number[]; st: Stroke; closed?: boolean }
  | { k: 'poly'; z: number; pts: number[]; fill: string; st?: Stroke }
  | { k: 'dot'; z: number; x: number; y: number; r: number; fill: string; ring?: Stroke }
  | { k: 'fn'; z: number; fn: (c: Ctx) => void };

/** A list of 3D things, painted back to front by their mean depth. Long lines are cut into chunks so that they
 *  sort with the surfaces around them. Good for meshes and scattered objects; for one convex object the three-pass
 *  order (back, inside, front) is cleaner. */
export class Layer3D {
  items: Item[] = [];
  /** alpha fades from 1 at depth fog[0] to fog[2] at depth fog[1] */
  fog: [number, number, number] | null = null;
  constructor(public cam: Camera) {}

  /** a polyline, split into chunks of `chunk` segments */
  line(pts: V3[], st: Stroke, chunk = 6) {
    if (pts.length < 2) return;
    const P = pts.map((p) => this.cam.project(p));
    for (let i = 0; i < P.length - 1; i += chunk) {
      const j = Math.min(P.length - 1, i + chunk);
      const flat: number[] = [];
      let z = 0;
      let behind = false;
      for (let k = i; k <= j; k++) {
        flat.push(P[k][0], P[k][1]);
        z += P[k][2];
        if (P[k][2] <= 0.06) behind = true;
      }
      if (behind) continue;
      this.items.push({ k: 'path', z: z / (j - i + 1), pts: flat, st });
    }
  }
  /** a closed loop */
  loop(pts: V3[], st: Stroke, chunk = 8) {
    this.line([...pts, pts[0]], st, chunk);
  }
  seg(a: V3, b: V3, st: Stroke) {
    this.line([a, b], st, 1);
  }
  /** a filled polygon (one face of a mesh), with an optional outline */
  poly(pts: V3[], fill: string, st?: Stroke, zBias = 0) {
    const P = pts.map((p) => this.cam.project(p));
    if (P.some((p) => p[2] <= 0.06)) return;
    const flat: number[] = [];
    let z = 0;
    for (const p of P) {
      flat.push(p[0], p[1]);
      z += p[2];
    }
    this.items.push({ k: 'poly', z: z / P.length + zBias, pts: flat, fill, st });
  }
  dot(p: V3, rPx: number, fill: string, ring?: Stroke, zBias = 0) {
    const q = this.cam.project(p);
    if (q[2] <= 0.06) return;
    this.items.push({ k: 'dot', z: q[2] + zBias, x: q[0], y: q[1], r: rPx, fill, ring });
  }
  /** anything drawn by hand at a 3D point: fn gets the screen position and pixels per world unit there */
  fn(p: V3, fn: (c: Ctx, x: number, y: number, s: number) => void, zBias = 0) {
    const q = this.cam.project(p);
    if (q[2] <= 0.06) return;
    const s = this.cam.scaleAt(p);
    this.items.push({ k: 'fn', z: q[2] + zBias, fn: (c) => fn(c, q[0], q[1], s) });
  }
  flush(c: Ctx) {
    this.items.sort((a, b) => b.z - a.z);
    const fog = this.fog;
    for (const it of this.items) {
      const fa = fog ? 1 + (fog[2] - 1) * clamp((it.z - fog[0]) / (fog[1] - fog[0])) : 1;
      c.globalAlpha = fa;
      if (it.k === 'path') {
        if ((it.st.a ?? 1) <= 0.003) continue;
        applyStroke(c, it.st, true);
        c.beginPath();
        c.moveTo(it.pts[0], it.pts[1]);
        for (let i = 2; i < it.pts.length; i += 2) c.lineTo(it.pts[i], it.pts[i + 1]);
        c.stroke();
      } else if (it.k === 'poly') {
        c.beginPath();
        c.moveTo(it.pts[0], it.pts[1]);
        for (let i = 2; i < it.pts.length; i += 2) c.lineTo(it.pts[i], it.pts[i + 1]);
        c.closePath();
        c.fillStyle = it.fill;
        c.fill();
        if (it.st) applyStroke(c, it.st, true), c.stroke();
      } else if (it.k === 'dot') {
        c.beginPath();
        c.arc(it.x, it.y, it.r, 0, Math.PI * 2);
        c.fillStyle = it.fill;
        c.fill();
        if (it.ring) applyStroke(c, it.ring, true), c.stroke();
      } else {
        c.save();
        it.fn(c);
        c.restore();
      }
    }
    c.globalAlpha = 1;
    c.setLineDash([]);
    this.items = [];
  }
}

function applyStroke(c: Ctx, st: Stroke, floors: boolean) {
  const col = st.c ?? WHITE;
  c.strokeStyle = rgba(col, st.a ?? 1);
  c.lineWidth = floors ? lineWidth(col, st.w ?? 2) : (st.w ?? 2);
  c.lineCap = st.cap ?? 'round';
  c.lineJoin = 'round';
  c.setLineDash(st.dash ?? []);
}

// ---- 2D

/** a 2D polyline in screen pixels, drawn at exactly the width given (axes, ticks, plots) */
export function path2(c: Ctx, pts: [number, number][], st: Stroke, closed = false) {
  if (pts.length < 2 || (st.a ?? 1) <= 0.003) return;
  applyStroke(c, st, false);
  c.beginPath();
  c.moveTo(pts[0][0], pts[0][1]);
  for (let i = 1; i < pts.length; i++) c.lineTo(pts[i][0], pts[i][1]);
  if (closed) c.closePath();
  c.stroke();
}

export type TextOpts = { size?: number; c?: RGB; a?: number; align?: CanvasTextAlign; base?: CanvasTextBaseline; italic?: boolean; weight?: number; family?: 'serif' | 'body' | 'mono'; track?: number };
/** text on the canvas, in the house serif by default. On screen: names and numbers only. */
export function text(c: Ctx, s: string, x: number, y: number, o: TextOpts = {}) {
  const a = o.a ?? 1;
  if (a <= 0.003) return;
  const fam = FONT[o.family ?? 'serif'];
  c.font = `${o.italic ? 'italic ' : ''}${o.weight ?? 500} ${o.size ?? 40}px ${fam}`;
  c.fillStyle = rgba(o.c ?? WHITE, a);
  c.textAlign = o.align ?? 'center';
  c.textBaseline = o.base ?? 'alphabetic';
  if (o.track) (c as unknown as { letterSpacing: string }).letterSpacing = `${o.track}px`;
  c.fillText(s, x, y);
  if (o.track) (c as unknown as { letterSpacing: string }).letterSpacing = '0px';
}
/** A number whose digits sit in fixed slots, so a running counter does not jitter. */
export function number(c: Ctx, s: string, x: number, y: number, o: TextOpts = {}) {
  const a = o.a ?? 1;
  if (a <= 0.003) return;
  const fam = FONT[o.family ?? 'serif'];
  c.font = `${o.italic ? 'italic ' : ''}${o.weight ?? 500} ${o.size ?? 40}px ${fam}`;
  c.fillStyle = rgba(o.c ?? WHITE, a);
  c.textBaseline = o.base ?? 'alphabetic';
  c.textAlign = 'center';
  const dw = c.measureText('0').width;
  const widths = [...s].map((ch) => (/[0-9]/.test(ch) ? dw : c.measureText(ch).width));
  const total = widths.reduce((p, q) => p + q, 0);
  let x0 = o.align === 'left' ? x : o.align === 'right' ? x - total : x - total / 2;
  [...s].forEach((ch, i) => {
    c.fillText(ch, x0 + widths[i] / 2, y);
    x0 += widths[i];
  });
}

// ---- grain and clearing

/** Fine grain over the whole frame, laid with soft-light so pure black stays pure black and any gradient is
 *  dithered (no banding after the re-encode). Four fixed tiles, chosen and shifted by the frame number. */
let GRAIN: HTMLCanvasElement[] | null = null;
export function grain(c: Ctx, frame: number, amount = 1) {
  if (!GRAIN) {
    GRAIN = [];
    for (let k = 0; k < 4; k++) {
      const cv = document.createElement('canvas');
      cv.width = 512;
      cv.height = 512;
      const g = cv.getContext('2d')!;
      const img = g.createImageData(512, 512);
      const r = rng(1234 + k * 77);
      for (let i = 0; i < 512 * 512; i++) {
        const v = 128 + (r() + r() - 1) * 28;
        img.data[i * 4] = img.data[i * 4 + 1] = img.data[i * 4 + 2] = v;
        img.data[i * 4 + 3] = 255;
      }
      g.putImageData(img, 0, 0);
      GRAIN.push(cv);
    }
  }
  c.save();
  c.setTransform(1, 0, 0, 1, 0, 0);
  c.globalCompositeOperation = 'soft-light';
  c.globalAlpha = amount;
  const tile = GRAIN[frame % 4];
  const ox = (frame * 173) % 512, oy = (frame * 311) % 512;
  for (let y = -oy; y < H; y += 512) for (let x = -ox; x < W; x += 512) c.drawImage(tile, x, y);
  c.restore();
}

/** reset the canvas state and paint it black */
export function clear(c: Ctx) {
  c.setTransform(1, 0, 0, 1, 0, 0);
  c.globalAlpha = 1;
  c.globalCompositeOperation = 'source-over';
  c.fillStyle = '#000';
  c.fillRect(0, 0, W, H);
}
