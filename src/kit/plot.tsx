/* eslint-disable @typescript-eslint/no-explicit-any */
import React from "react";
import { back, eio, eo, seg } from "../lib";
import { F } from "../theme";
import { roleColor } from "./tex";
import type { Ctx, El } from "./els";

// A plot drawn from numbers: axes, curves that write themselves on, dots that land on them.
//
//   { "t": "plot", "in": "5", "x": 150, "y": 300, "w": 700, "h": 600, "xr": [-7, 3], "yr": [0, 36],
//     "axes": { "in": "5", "x": { "at": 0, "ticks": [-6, -4, -2], "label": "real part" },
//                          "y": { "at": 0, "ticks": [10, 20, 30], "label": "imaginary part" } },
//     "curves": [ { "points": [[0.5, 0], [1.2, 0.1], …], "c": "ink", "w": 5, "in": "5:every", "dur": 2,
//                   "ease": "linear", "step": false, "label": "size of zeta", "at": 0.7, "rot": true } ],
//     "lines":  [ { "x": 0.5, "c": "pen", "in": "5:real", "dash": true, "label": "real part 1/2" } ],   (or "y": …)
//     "dots":   [ { "x": 0.5, "y": 14.13, "c": "pen", "in": "5:zero", "label": "14.13" },
//                 { "x": 0.5, "y": 21.02, "on": 0 } ],        "on": lands when curve 0, drawn at "ease": "linear", gets there
//     "notes":  [ { "x": 3.9, "y": 18, "text": "two lines\nof words", "c": "muted", "in": "5:zeta", "size": 30 } ],
//     "title": "…", "note": "…",
//     "grid": { "x": 10, "y": 50 },                               faint lines every so many units
//     "bands": [ { "a": 0, "b": 1, "c": "mark", "o": 0.14, "in": "19" } ] }      the space between curves 0 and 1, shaded
//
// A curve may also take "fill": 0.12 (the area under it, down to the x axis, filled as the pen moves), "area": 0.08
// (a closed shape filled) and "tracer": true (a dot rides the pen; "stay" leaves it at the end).
//
// x, y, w, h place the plot area on the 1920×1080 page; xr and yr are the numbers at its edges.
// Colours are roles (ink, pen, mark, red, muted, key, val, h0…h7). Every part takes its own `in`.

const vis = (t: number, a: number, b?: number | null, fi = 0.3, fo = 0.35) => seg(t, a, fi) * (b == null ? 1 : 1 - seg(t, b, fo));

// a tick is a number, or [number, "words to print there"]
const tick = (v: any): [number, string] => (Array.isArray(v) ? [v[0], String(v[1])] : [v, String(v)]);

// How far along a drawn line (0…1 of its length) the point nearest to `target` is: the moment the pen gets there.
export const reach = (px: number[][], target: number[]) => {
  let total = 0;
  let best = 0;
  let bd = Infinity;
  const cum = [0];
  for (let i = 1; i < px.length; i++) cum.push((total += Math.hypot(px[i][0] - px[i - 1][0], px[i][1] - px[i - 1][1])));
  for (let i = 0; i < px.length; i++) {
    const d = Math.hypot(px[i][0] - target[0], px[i][1] - target[1]);
    if (d < bd) [bd, best] = [d, i];
  }
  return total > 0 ? cum[best] / total : 0;
};

export const Plot: React.FC<{ el: El; ctx: Ctx }> = ({ el, ctx }) => {
  const { t, th } = ctx;
  const o = vis(t, el.in, el.out, 0.3, 0.4);
  if (o <= 0) return null;
  const [x0, x1]: number[] = el.xr ?? [0, 1];
  const [y0, y1]: number[] = el.yr ?? [0, 1];
  const X = (v: number) => el.x + ((v - x0) / (x1 - x0)) * el.w;
  const Y = (v: number) => el.y + el.h - ((v - y0) / (y1 - y0)) * el.h;
  const col = (c?: string) => roleColor(th, c ?? "ink");
  const ax = el.axes;
  const axIn = ax?.in ?? el.in;
  const axP = eio(seg(t, axIn, 0.7));
  const axC = col(ax?.c ?? "muted");
  const xAt = ax?.x?.at ?? y0;
  const yAt = ax?.y?.at ?? x0;
  const texts: React.ReactNode[] = [];
  const say = (key: string, x: number, y: number, text: string, style: React.CSSProperties, opacity: number, rot = 0, anchor = "-50%, -50%") =>
    texts.push(
      <div key={key} data-box={opacity > 0.4 ? `plot “${String(text).slice(0, 20)}”` : undefined} style={{ position: "absolute", left: x, top: y, transform: `translate(${anchor}) rotate(${rot}deg)`, whiteSpace: "pre", lineHeight: 1.25, opacity, fontFamily: F.sans, fontWeight: 600, ...style }}>
        {text}
      </div>,
    );

  if (ax) {
    const tl = seg(t, axIn + 0.45, 0.35);
    for (const v of (ax.x?.ticks ?? []).map(tick)) say(`xt${v[0]}`, X(v[0]), Y(xAt) + 34, v[1], { fontSize: 26, color: axC, fontFamily: F.mono, fontWeight: 400 }, tl);
    for (const v of (ax.y?.ticks ?? []).map(tick)) say(`yt${v[0]}`, X(yAt) - 18, Y(v[0]), v[1], { fontSize: 26, color: axC, fontFamily: F.mono, fontWeight: 400 }, tl, 0, "-100%, -50%");
    if (ax.x?.label) say("xl", X(x1) + 18, Y(xAt), ax.x.label, { fontSize: 28, color: axC }, tl, 0, "0, -50%");
    if (ax.y?.label) say("yl", X(yAt), el.y - 12, ax.y.label, { fontSize: 28, color: axC }, tl, 0, "-50%, -100%");
  }
  if (el.title) say("title", el.x + el.w / 2, el.y - 64, el.title, { fontSize: el.tsize ?? 44, fontWeight: 700, color: col(el.tc ?? "ink") }, seg(t, el.titleIn ?? el.in, 0.4));
  if (el.note) say("note", el.x + el.w / 2, el.y + el.h + 82, el.note, { fontSize: el.nsize ?? 34, color: col(el.nc ?? "muted") }, seg(t, el.noteIn ?? el.in + 0.4, 0.4));
  (el.notes ?? []).forEach((n: any, i: number) => say(`n${i}`, X(n.x), Y(n.y), n.text, { fontSize: n.size ?? 30, color: col(n.c ?? "muted"), fontWeight: n.weight ?? 600 }, vis(t, n.in ?? el.in, n.out), 0, n.anchor === "right" ? "-100%, -50%" : n.anchor === "center" ? "-50%, -50%" : "0, -50%"));
  const pxOf = (pts: number[][]) => pts.map((q) => [X(q[0]), Y(q[1])]);

  const under: React.ReactNode[] = [];
  const heads: React.ReactNode[] = [];
  const curves: React.ReactNode[] = (el.curves ?? []).map((c: any, i: number) => {
    const pts: number[][] = c.points ?? [];
    if (pts.length < 2) return null;
    let d = `M ${X(pts[0][0]).toFixed(1)} ${Y(pts[0][1]).toFixed(1)}`;
    for (let k = 1; k < pts.length; k++) d += c.step ? ` H ${X(pts[k][0]).toFixed(1)} V ${Y(pts[k][1]).toFixed(1)}` : ` L ${X(pts[k][0]).toFixed(1)} ${Y(pts[k][1]).toFixed(1)}`;
    const dur = c.dur ?? 1.4;
    const raw = seg(t, c.in ?? el.in, dur);
    const p = c.ease === "linear" ? raw : eio(raw);
    const cc = col(c.c);
    if (c.label) {
      const at = c.at ?? 0.75;
      const win = Math.max(1, Math.round(pts.length * 0.08)); // the slope over a stretch, so steps and wiggles do not tilt the words
      const k = Math.max(win, Math.min(pts.length - 1 - win, Math.round(at * (pts.length - 1))));
      const [ax0, ay0] = [X(pts[k - win][0]), Y(pts[k - win][1])];
      const [ax1, ay1] = [X(pts[k + win][0]), Y(pts[k + win][1])];
      const rot = c.rot ? (Math.atan2(ay1 - ay0, ax1 - ax0) * 180) / Math.PI : 0;
      say(`cl${i}`, X(pts[k][0]) + (c.dx ?? 0), Y(pts[k][1]) + (c.dy ?? -30), c.label, { fontSize: c.lsize ?? 32, color: cc, fontWeight: 700 }, seg(t, (c.in ?? el.in) + dur * Math.min(at, 0.9), 0.4), rot);
    }
    if ((c.fill || c.tracer) && raw > 0) {
      // the part of the curve the pen has drawn so far
      const px = pxOf(pts);
      let total = 0;
      const cum = [0];
      for (let k = 1; k < px.length; k++) cum.push((total += Math.hypot(px[k][0] - px[k - 1][0], px[k][1] - px[k - 1][1])));
      const dist = p * total;
      const drawn: number[][] = [px[0]];
      let k = 1;
      while (k < px.length && cum[k] <= dist) drawn.push(px[k++]);
      if (k < px.length) {
        const u = (dist - cum[k - 1]) / (cum[k] - cum[k - 1] || 1);
        drawn.push([px[k - 1][0] + (px[k][0] - px[k - 1][0]) * u, px[k - 1][1] + (px[k][1] - px[k - 1][1]) * u]);
      }
      const head = drawn[drawn.length - 1];
      if (c.fill && drawn.length > 1) under.push(<path key={`f${i}`} d={`M ${drawn[0][0].toFixed(1)} ${Y(xAt).toFixed(1)} ` + drawn.map((q) => `L ${q[0].toFixed(1)} ${q[1].toFixed(1)}`).join(" ") + ` L ${head[0].toFixed(1)} ${Y(xAt).toFixed(1)} Z`} fill={cc} opacity={c.fill} />);
      if (c.tracer && (raw < 1 || c.tracer === "stay")) heads.push(<circle key={`h${i}`} cx={head[0]} cy={head[1]} r={(c.w ?? 5) * 1.9} fill={cc} />);
    }
    if (c.area) under.push(<path key={`a${i}`} d={d + " Z"} fill={cc} opacity={c.area * seg(t, (c.in ?? el.in) + dur * 0.7, 0.6)} />);
    return <path key={`c${i}`} d={d} pathLength={1} fill="none" stroke={cc} strokeWidth={c.w ?? 5} strokeLinecap="round" strokeLinejoin="round" strokeDasharray="1 1" strokeDashoffset={1 - p} opacity={raw > 0 ? 1 : 0} />;
  });
  (el.bands ?? []).forEach((b: any, i: number) => {
    const [ca, cb] = [el.curves?.[b.a], el.curves?.[b.b]];
    if (!ca || !cb) return;
    const poly = [...pxOf(ca.points), ...pxOf(cb.points).reverse()];
    under.push(<path key={`b${i}`} d={poly.map((q, k) => `${k ? "L" : "M"} ${q[0].toFixed(1)} ${q[1].toFixed(1)}`).join(" ") + " Z"} fill={col(b.c ?? "mark")} opacity={(b.o ?? 0.12) * seg(t, b.in ?? el.in, b.dur ?? 0.8)} />);
  });
  const grid: React.ReactNode[] = [];
  if (el.grid) {
    const gp = seg(t, el.grid.in ?? axIn, 0.8);
    const eps = 1e-9;
    if (el.grid.x) for (let v = Math.ceil(x0 / el.grid.x) * el.grid.x; v <= x1 + eps; v += el.grid.x) grid.push(<line key={`gx${v.toFixed(4)}`} x1={X(v)} y1={Y(y0)} x2={X(v)} y2={Y(y1)} stroke={th.faint} strokeWidth={1.5} opacity={0.55 * gp} />);
    if (el.grid.y) for (let v = Math.ceil(y0 / el.grid.y) * el.grid.y; v <= y1 + eps; v += el.grid.y) grid.push(<line key={`gy${v.toFixed(4)}`} x1={X(x0)} y1={Y(v)} x2={X(x1)} y2={Y(v)} stroke={th.faint} strokeWidth={1.5} opacity={0.55 * gp} />);
  }

  const lines: React.ReactNode[] = (el.lines ?? []).map((l: any, i: number) => {
    const p = eio(seg(t, l.in ?? el.in, l.dur ?? 0.7));
    const cc = col(l.c ?? "pen");
    const vert = l.x != null;
    const a = vert ? [X(l.x), Y(l.from ?? y0)] : [X(l.from ?? x0), Y(l.y)];
    const b = vert ? [X(l.x), Y(l.to ?? y1)] : [X(l.to ?? x1), Y(l.y)];
    const e = [a[0] + (b[0] - a[0]) * p, a[1] + (b[1] - a[1]) * p];
    if (l.label) say(`ll${i}`, b[0] + (l.dx ?? 18), b[1] + (l.dy ?? 14), l.label, { fontSize: l.lsize ?? 32, color: cc, fontWeight: 700 }, seg(t, l.lin ?? (l.in ?? el.in) + 0.5, 0.4), 0, "0, -50%");
    return <line key={`l${i}`} x1={a[0]} y1={a[1]} x2={e[0]} y2={e[1]} stroke={cc} strokeWidth={l.w ?? 4} strokeLinecap="round" strokeDasharray={l.dash ? "14 12" : undefined} opacity={p > 0 ? 1 : 0} />;
  });

  const dots: React.ReactNode[] = (el.dots ?? []).map((dt: any, i: number) => {
    const on = dt.on != null ? el.curves?.[dt.on] : null;
    const at = on ? (on.in ?? el.in) + (on.dur ?? 1.4) * reach(pxOf(on.points), [X(dt.x), Y(dt.y)]) : (dt.in ?? el.in);
    const p = seg(t, at, 0.3);
    if (p <= 0) return null;
    const cc = col(dt.c ?? "pen");
    const r = dt.r ?? 11;
    const ring = seg(t, at, 0.7);
    if (dt.label) say(`dl${i}`, X(dt.x) + (dt.lx ?? 22), Y(dt.y) + (dt.ly ?? 0), dt.label, { fontSize: dt.lsize ?? 26, color: col(dt.lc ?? dt.c ?? "pen"), fontFamily: dt.mono === false ? F.sans : F.mono, fontWeight: 600 }, seg(t, at + 0.1, 0.3), 0, "0, -50%");
    return (
      <g key={`d${i}`}>
        {ring < 1 ? <circle cx={X(dt.x)} cy={Y(dt.y)} r={r + 34 * eo(ring)} fill="none" stroke={cc} strokeWidth={3} opacity={0.7 * (1 - ring)} /> : null}
        <circle cx={X(dt.x)} cy={Y(dt.y)} r={r * back(p)} fill={cc} />
      </g>
    );
  });

  return (
    <div style={{ position: "absolute", left: 0, top: 0, width: 1920, height: 1080, opacity: o, pointerEvents: "none" }}>
      <svg width={1920} height={1080} style={{ position: "absolute", left: 0, top: 0, overflow: "visible" }}>
        {grid}
        {under}
        {ax ? (
          <g stroke={axC} strokeWidth={3} strokeLinecap="round">
            <line x1={X(x0)} y1={Y(xAt)} x2={X(x0) + (X(x1) - X(x0)) * axP} y2={Y(xAt)} />
            <line x1={X(yAt)} y1={Y(y0)} x2={X(yAt)} y2={Y(y0) + (Y(y1) - Y(y0)) * axP} />
            {(ax.x?.ticks ?? []).map((w: any) => tick(w)[0]).map((v: number) => (
              <line key={`tx${v}`} x1={X(v)} y1={Y(xAt) - 8} x2={X(v)} y2={Y(xAt) + 8} opacity={seg(t, axIn + 0.45, 0.35)} />
            ))}
            {(ax.y?.ticks ?? []).map((w: any) => tick(w)[0]).map((v: number) => (
              <line key={`ty${v}`} x1={X(yAt) - 8} y1={Y(v)} x2={X(yAt) + 8} y2={Y(v)} opacity={seg(t, axIn + 0.45, 0.35)} />
            ))}
          </g>
        ) : null}
        {lines}
        {curves}
        {heads}
        {dots}
      </svg>
      {texts}
    </div>
  );
};
