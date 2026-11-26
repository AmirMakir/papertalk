/* eslint-disable @typescript-eslint/no-explicit-any */
import React from "react";
import { back, eio, eo, seg } from "../lib";
import { F } from "../theme";
import { roleColor } from "./tex";
import type { Ctx, El } from "./els";

// Geometry that moves: points on a plane, wires between them, and their lengths measured live, frame by frame.
//
//   { "t": "geo", "in": "9", "out": "10-0.3", "x": 460, "y": 140, "w": 1000, "h": 760, "xr": [-1.6, 1.6], "yr": [-1.2, 1.2],
//     "grid": { "step": 0.2, "in": "9" },                                   a faint plane behind
//     "warp": [ { "in": "10:shorter", "to": 0.35, "dur": 1.6 } ],           pulls the whole plane towards its centre
//     "circles": [ { "at": [0, 0], "r": 1, "c": "muted", "in": "9" } ],
//     "points": { "A": { "at": [-1, 0], "c": "mark", "r": 13, "in": "9" },
//                 "H": { "at": [0, 0], "path": [ { "in": "10:rigid", "dur": 3, "via": [[0.3, 0.2], [0, 0.35], [0, 0]] } ], "drift": 0.05 } },
//     "segs": [ { "a": "A", "b": "H", "c": "ink", "w": 5, "in": "9:wires", "ticks": 0.25, "len": true } ],
//     "sum": { "x": 960, "y": 120, "label": "wire used", "in": "10", "fix": 2, "base": 4, "size": 96 } }
//
// A point follows its `path` moves in turn and may `drift` a little for ever; a wire's length and the `sum` of all
// wires are computed from where the points are in that frame, in the plot's own units, so the numbers are real.

const vis = (t: number, a: number, b?: number | null, fi = 0.3, fo = 0.35) => seg(t, a, fi) * (b == null ? 1 : 1 - seg(t, b, fo));

const alongPoly = (pts: number[][], p: number) => {
  let total = 0;
  const cum = [0];
  for (let i = 1; i < pts.length; i++) cum.push((total += Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1])));
  if (total === 0) return pts[pts.length - 1];
  const d = p * total;
  let i = 1;
  while (i < pts.length - 1 && cum[i] < d) i++;
  const u = (d - cum[i - 1]) / (cum[i] - cum[i - 1] || 1);
  return [pts[i - 1][0] + (pts[i][0] - pts[i - 1][0]) * u, pts[i - 1][1] + (pts[i][1] - pts[i - 1][1]) * u];
};

export const Geo: React.FC<{ el: El; ctx: Ctx }> = ({ el, ctx }) => {
  const { t, th } = ctx;
  const o = vis(t, el.in, el.out, 0.3, 0.4);
  if (o <= 0) return null;
  const [x0, x1]: number[] = el.xr;
  const [y0, y1]: number[] = el.yr;
  const X = (v: number) => el.x + ((v - x0) / (x1 - x0)) * el.w;
  const Y = (v: number) => el.y + el.h - ((v - y0) / (y1 - y0)) * el.h;
  const col = (c?: string) => roleColor(th, c ?? "ink");

  // the warp: how far the plane is pulled towards its centre at this moment
  let amt = 0;
  for (const k of el.warp ?? []) amt += ((k.to ?? 0) - amt) * eio(seg(t, k.in, k.dur ?? 1.2));
  const [cx, cy] = el.centre ?? [0, 0];
  const sig = el.sigma ?? 0.9;
  const W = (q: number[]) => {
    if (!amt) return q;
    const r2 = (q[0] - cx) ** 2 + (q[1] - cy) ** 2;
    const f = 1 - amt * Math.exp(-r2 / (sig * sig));
    return [cx + (q[0] - cx) * f, cy + (q[1] - cy) * f];
  };
  const P = (q: number[]) => { const w = W(q); return [X(w[0]), Y(w[1])]; };

  // where every point is now
  const pos: Record<string, number[]> = {};
  Object.entries<any>(el.points ?? {}).forEach(([id, pt], i) => {
    let q: number[] = pt.at;
    for (const mv of pt.path ?? []) {
      const p = seg(t, mv.in, mv.dur ?? 2);
      if (p > 0) q = alongPoly([q, ...mv.via], mv.ease === "linear" ? p : eio(p));
    }
    if (pt.drift) {
      const a = pt.drift * seg(t, pt.driftIn ?? pt.in ?? el.in, 1.5);
      q = [q[0] + a * Math.sin(t * 0.55 + i * 2.1), q[1] + a * Math.cos(t * 0.43 + i * 1.3)];
    }
    pos[id] = q;
  });

  const texts: React.ReactNode[] = [];
  const say = (key: string, x: number, y: number, text: string, style: React.CSSProperties, opacity: number, box = true) =>
    texts.push(
      <div key={key} data-box={box && opacity > 0.4 ? `geo “${String(text).slice(0, 18)}”` : undefined} style={{ position: "absolute", left: x, top: y, transform: "translate(-50%, -50%)", whiteSpace: "pre", lineHeight: 1.2, opacity, fontFamily: F.sans, fontWeight: 700, textAlign: "center", fontVariantNumeric: "tabular-nums", ...style }}>
        {text}
      </div>,
    );

  // the plane
  const grid: React.ReactNode[] = [];
  if (el.grid) {
    const g = el.grid;
    const gp = seg(t, g.in ?? el.in, 0.9);
    const step = g.step ?? 0.5;
    const N = 36;
    const line = (a: number[], b: number[], key: string, major: boolean) => {
      let d = "";
      for (let k = 0; k <= N; k++) {
        const q = P([a[0] + ((b[0] - a[0]) * k) / N, a[1] + ((b[1] - a[1]) * k) / N]);
        d += `${k ? "L" : "M"}${q[0].toFixed(1)} ${q[1].toFixed(1)}`;
      }
      grid.push(<path key={key} d={d} fill="none" stroke={th.faint} strokeWidth={major ? 2.4 : 1.6} opacity={(major ? 1 : 0.75) * gp} />);
    };
    const eps = 1e-6;
    for (let v = Math.ceil(x0 / step) * step; v <= x1 + eps; v += step) line([v, y0], [v, y1], `gx${v.toFixed(3)}`, Math.abs(v - cx) < eps);
    for (let v = Math.ceil(y0 / step) * step; v <= y1 + eps; v += step) line([x0, v], [x1, v], `gy${v.toFixed(3)}`, Math.abs(v - cy) < eps);
  }

  const circles = (el.circles ?? []).map((c: any, i: number) => {
    const p = eio(seg(t, c.in ?? el.in, c.dur ?? 0.9));
    const N = 96;
    let d = "";
    for (let k = 0; k <= N; k++) {
      const a = -Math.PI / 2 + (2 * Math.PI * k) / N;
      const q = P([c.at[0] + c.r * Math.cos(a), c.at[1] + c.r * Math.sin(a)]);
      d += `${k ? "L" : "M"}${q[0].toFixed(1)} ${q[1].toFixed(1)}`;
    }
    return <path key={`o${i}`} d={d} pathLength={1} fill={c.fill ? col(c.c ?? "muted") : "none"} fillOpacity={c.fill ? c.fill * p : 0} stroke={col(c.c ?? "muted")} strokeWidth={c.w ?? 2.5} strokeDasharray="1 1" strokeDashoffset={1 - p} opacity={p > 0 ? 1 : 0} />;
  });

  // wires, measured where they are drawn
  let total = 0;
  const sumOf: number[] | null = Array.isArray(el.sum?.of) ? el.sum.of : null;
  const segs = (el.segs ?? []).map((s: any, i: number) => {
    const [a, b] = [pos[s.a], pos[s.b]];
    if (!a || !b) return null;
    const N = amt ? 24 : 1;
    const pts: number[][] = [];
    const world: number[][] = [];
    for (let k = 0; k <= N; k++) {
      const q = [a[0] + ((b[0] - a[0]) * k) / N, a[1] + ((b[1] - a[1]) * k) / N];
      world.push(W(q));
      pts.push(P(q));
    }
    let len = 0;
    for (let k = 1; k < world.length; k++) len += Math.hypot(world[k][0] - world[k - 1][0], world[k][1] - world[k - 1][1]);
    const at = s.in ?? el.in;
    const p = eo(seg(t, at, s.dur ?? 0.5)) * (s.out == null ? 1 : 1 - seg(t, s.out, 0.3));
    if (p > 0 && (!sumOf || sumOf.includes(i))) total += len;
    if (p <= 0) return null;
    let cc = col(s.c);
    for (const k of s.recolor ?? []) if (t >= k.in) cc = col(k.c);
    const d = pts.map((q, k) => `${k ? "L" : "M"}${q[0].toFixed(1)} ${q[1].toFixed(1)}`).join("");
    const ticks: React.ReactNode[] = [];
    if (s.ticks) {
      const flat = Math.hypot(b[0] - a[0], b[1] - a[1]);
      const n = Math.floor(flat / s.ticks + 1e-6);
      for (let k = 1; k <= n; k++) {
        const u = (k * s.ticks) / flat;
        if (u > p || u > 0.985) break;
        const q = P([a[0] + (b[0] - a[0]) * u, a[1] + (b[1] - a[1]) * u]);
        const q2 = P([a[0] + (b[0] - a[0]) * Math.min(1, u + 0.02), a[1] + (b[1] - a[1]) * Math.min(1, u + 0.02)]);
        const L = Math.hypot(q2[0] - q[0], q2[1] - q[1]) || 1;
        const [nx, ny] = [-(q2[1] - q[1]) / L, (q2[0] - q[0]) / L];
        const tl = s.tick ?? 9;
        ticks.push(<line key={k} x1={q[0] - nx * tl} y1={q[1] - ny * tl} x2={q[0] + nx * tl} y2={q[1] + ny * tl} stroke={cc} strokeWidth={2.5} strokeLinecap="round" opacity={0.85} />);
      }
    }
    if (s.len) {
      const mid = pts[Math.floor(pts.length / 2)];
      const q0 = pts[0];
      const q1 = pts[pts.length - 1];
      const L = Math.hypot(q1[0] - q0[0], q1[1] - q0[1]) || 1;
      const off = s.loff ?? 34;
      const [nx, ny] = [-(q1[1] - q0[1]) / L, (q1[0] - q0[0]) / L];
      const m2 = pts.length > 2 ? mid : [(q0[0] + q1[0]) / 2, (q0[1] + q1[1]) / 2];
      say(`sl${i}`, m2[0] + nx * off * (s.lside ?? 1), m2[1] + ny * off * (s.lside ?? 1), len.toFixed(s.fix ?? 1), { fontSize: s.lsize ?? 36, color: col(s.lc ?? "mark"), fontFamily: F.serif, fontWeight: 600 }, seg(t, s.lenIn ?? at + 0.4, 0.3) * p, false);
    }
    return (
      <g key={`s${i}`}>
        <path d={d} pathLength={1} fill="none" stroke={cc} strokeWidth={s.w ?? 5} strokeLinecap="round" strokeLinejoin="round" strokeDasharray={s.dash ? undefined : "1 1"} strokeDashoffset={s.dash ? undefined : 1 - p} opacity={s.dash ? p * 0.8 : 1} />
        {ticks}
      </g>
    );
  });

  const points = Object.entries<any>(el.points ?? {}).map(([id, pt]) => {
    const at = pt.in ?? el.in;
    const p = seg(t, at, 0.3) * (pt.out == null ? 1 : 1 - seg(t, pt.out, 0.3));
    if (p <= 0) return null;
    const q = P(pos[id]);
    const r = pt.r ?? 12;
    const cc = col(pt.c);
    const ring = seg(t, at, 0.7);
    if (pt.label) say(`pl${id}`, q[0] + (pt.lx ?? 0), q[1] + (pt.ly ?? -r - 30), pt.label, { fontSize: pt.lsize ?? 34, color: col(pt.lc ?? pt.c) }, seg(t, at + 0.15, 0.3) * p);
    return (
      <g key={`p${id}`}>
        {ring < 1 ? <circle cx={q[0]} cy={q[1]} r={r + 30 * eo(ring)} fill="none" stroke={cc} strokeWidth={3} opacity={0.6 * (1 - ring)} /> : null}
        <circle cx={q[0]} cy={q[1]} r={r * back(Math.min(1, p))} fill={pt.hollow ? th.bg : cc} stroke={cc} strokeWidth={pt.hollow ? 4 : 0} />
      </g>
    );
  });

  if (el.sum) {
    const s = el.sum;
    const sp = vis(t, s.in ?? el.in, s.out);
    const low = s.base != null && total < s.base - 0.004;
    const high = s.base != null && total > s.base + 0.004;
    if (s.label) say("suml", s.x, s.y - (s.size ?? 96) * 0.78, s.label, { fontSize: s.lsize ?? 36, color: th.muted, fontWeight: 600 }, sp);
    say("sum", s.x, s.y, total.toFixed(s.fix ?? 2), { fontSize: s.size ?? 96, fontFamily: F.serif, fontWeight: 600, color: low ? th.mark : col(s.c) }, sp);
    if (s.base != null && s.note !== false) {
      const txt = low ? (s.below ?? "shorter") : high ? (s.above ?? "longer") : (s.same ?? "");
      if (txt) say("sumn", s.x, s.y + (s.size ?? 96) * 0.72, txt, { fontSize: s.nsize ?? 38, color: low ? th.mark : th.muted, fontWeight: 600 }, sp, false);
    }
  }
  (el.notes ?? []).forEach((n: any, i: number) => say(`n${i}`, X(n.x), Y(n.y), n.text, { fontSize: n.size ?? 34, color: col(n.c ?? "muted"), fontWeight: n.weight ?? 600, fontFamily: n.serif ? F.serif : F.sans }, vis(t, n.in ?? el.in, n.out)));

  return (
    <div style={{ position: "absolute", left: 0, top: 0, width: 1920, height: 1080, opacity: o, pointerEvents: "none" }}>
      <svg width={1920} height={1080} style={{ position: "absolute", left: 0, top: 0 }}>
        {grid}
        {circles}
        {segs}
        {points}
      </svg>
      {texts}
    </div>
  );
};
