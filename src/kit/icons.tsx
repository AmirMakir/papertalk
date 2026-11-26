/* eslint-disable @typescript-eslint/no-explicit-any */
import React from "react";
import { back, eo, seg } from "../lib";
import { F } from "../theme";
import { roleColor } from "./tex";
import type { Ctx, El } from "./els";

// Small line drawings placed by hand: the thing the voice names, drawn instead of written.
//
//   { "t": "icons", "in": "8", "out": "9-0.3",
//     "items": [ { "name": "paper", "x": 640, "y": 420, "s": 280, "c": "mark", "in": "8", "label": "Claude" },
//                { "name": "text", "text": "≈", "x": 960, "y": 420, "size": 160, "serif": true, "in": "8:alike" },
//                { "name": "dots", "x": 300, "y": 760, "n": 70, "cols": 1, "cw": 200, "ch": 4, "gap": 3, "up": true, "num": true, "in": "20:seventy" } ],
//     "links": [ { "a": 0, "b": 1, "in": "9", "c": "muted", "dash": true, "label": "cites" } ] }
//
// Names: paper, chip, person, machine, grid, lens, loop, flat, curved, tree, runs, check, cross (drawings, stroke only),
// text (words or a sign), dots (n cells, counted in: a stack of pages, a block of files).
// x, y are the centre of a drawing on the 1920×1080 page and s its size; for dots they are the top-left corner
// (the bottom-left with "up": the stack grows upwards). Each item takes its own `in` and `out`; a link is an arrow
// from item a to item b. Colours are roles; a shape may carry its own (the lattice of `flat` is muted).

type Shape = { d?: string; o?: [number, number, number]; fill?: boolean; role?: string; dash?: boolean; soft?: boolean };
const P = (d: string, role?: string, dash?: boolean): Shape => ({ d, role, dash });
const S = (d: string): Shape => ({ d, soft: true }); // a closed outline, filled softly with its own colour
const O = (x: number, y: number, r: number, role?: string): Shape => ({ o: [x, y, r], role });
const D = (x: number, y: number, r = 4.5, role?: string): Shape => ({ o: [x, y, r], fill: true, role });

const LAT = [20, 40, 60, 80];
const ICONS: Record<string, Shape[]> = {
  paper: [S("M24 8 H62 L78 24 V92 H24 Z"), P("M62 8 V24 H78"), P("M35 42 H67"), P("M35 55 H67"), P("M35 68 H56")],
  chip: [S("M28 28 H72 V72 H28 Z"), P("M41 41 H59 V59 H41 Z"), P("M38 28 V15 M50 28 V15 M62 28 V15"), P("M38 72 V85 M50 72 V85 M62 72 V85"), P("M28 38 H15 M28 50 H15 M28 62 H15"), P("M72 38 H85 M72 50 H85 M72 62 H85")],
  person: [{ o: [50, 32, 15], soft: true }, S("M20 90 C20 60 80 60 80 90 Z")],
  machine: [S("M22 12 H78 V52 H22 Z"), D(38, 32, 4), D(50, 32, 4), D(62, 32, 4), P("M42 52 L50 66 L58 52"), S("M6 68 H94 V90 H6 Z"), P("M28 68 V90 M50 68 V90 M72 68 V90")],
  grid: [P("M26 10 H14 V90 H26"), P("M74 10 H86 V90 H74"), ...[28, 50, 72].flatMap((y) => [34, 50, 66].map((x) => D(x, y, 4.5)))],
  lens: [{ o: [42, 42, 26], soft: true }, P("M61 61 L88 88")],
  loop: [P("M65 24 A30 30 0 1 1 35 24"), P("M23 23 L35 24 L30 35")],
  // flat space: a square lattice and the straight route between two corners
  flat: [...LAT.map((v) => P(`M10 ${v} H90`, "muted")), ...LAT.map((v) => P(`M${v} 10 V90`, "muted")), P("M20 80 L80 20"), D(20, 80, 5), D(80, 20, 5)],
  // a pinched lattice: the same two corners, and a route through the pinch
  curved: [
    ...[[20, 36], [40, 47], [60, 53], [80, 64]].map(([v, q]) => P(`M10 ${v} Q50 ${q} 90 ${v}`, "muted")),
    ...[[20, 36], [40, 47], [60, 53], [80, 64]].map(([v, q]) => P(`M${v} 10 Q${q} 50 ${v} 90`, "muted")),
    P("M20 80 Q50 50 80 20", "mark"),
    D(20, 80, 5),
    D(80, 20, 5),
  ],
  // a circuit that keeps branching: large
  tree: [
    P("M50 12 L30 36 M50 12 L70 36"),
    P("M30 36 L20 60 M30 36 L40 60 M70 36 L60 60 M70 36 L80 60"),
    P("M20 60 L14 84 M20 60 L26 84 M40 60 L34 84 M40 60 L46 84 M60 60 L54 84 M60 60 L66 84 M80 60 L74 84 M80 60 L86 84"),
    D(50, 12, 4), D(30, 36, 4), D(70, 36, 4), ...[20, 40, 60, 80].map((x) => D(x, 60, 3.5)), ...[14, 26, 34, 46, 54, 66, 74, 86].map((x) => D(x, 84, 3)),
  ],
  // one start, three runs
  runs: [P("M10 50 H34"), P("M34 50 L58 22 H88"), P("M34 50 H88"), P("M34 50 L58 78 H88"), D(10, 50, 5), D(88, 22, 4), D(88, 50, 4), D(88, 78, 4)],
  check: [P("M18 54 L42 78 L84 24")],
  cross: [P("M24 24 L76 76"), P("M76 24 L24 76")],
};
const MARKS = new Set(["check", "cross"]);

const vis = (t: number, a: number, b?: number | null, fi = 0.25, fo = 0.3) => seg(t, a, fi) * (b == null ? 1 : 1 - seg(t, b, fo));
const rad = (it: any) => (it.name === "text" ? (it.r ?? Math.max(50, (it.size ?? 60) * 0.7)) : it.name === "dots" ? (it.r ?? 60) : (it.s ?? 160) / 2);

export const Icons: React.FC<{ el: El; ctx: Ctx }> = ({ el, ctx }) => {
  const { t, th } = ctx;
  const o = vis(t, el.in, el.out, 0.2, 0.35);
  if (o <= 0) return null;
  const items: any[] = el.items ?? [];
  const out: React.ReactNode[] = [];
  const lines: React.ReactNode[] = [];

  (el.links ?? []).forEach((l: any, i: number) => {
    const A = items[l.a];
    const B = items[l.b];
    if (!A || !B) return;
    const at = l.in ?? el.in;
    const p = eo(seg(t, at, l.dur ?? 0.5)) * (l.out == null ? 1 : 1 - seg(t, l.out, 0.3));
    if (p <= 0) return;
    const [ax, ay, bx, by] = [l.ax ?? A.x, l.ay ?? A.y, l.bx ?? B.x, l.by ?? B.y];
    const len = Math.hypot(bx - ax, by - ay) || 1;
    const [ux, uy] = [(bx - ax) / len, (by - ay) / len];
    const g = l.gap ?? 16;
    const [x1, y1] = [ax + ux * (rad(A) + g), ay + uy * (rad(A) + g)];
    const [x2, y2] = [bx - ux * (rad(B) + g), by - uy * (rad(B) + g)];
    const [ex, ey] = [x1 + (x2 - x1) * p, y1 + (y2 - y1) * p];
    const col = roleColor(th, l.c ?? "muted");
    const w = l.w ?? 4;
    const h = 16;
    lines.push(
      <g key={`l${i}`} opacity={Math.min(1, p * 3)}>
        <line x1={x1} y1={y1} x2={ex} y2={ey} stroke={col} strokeWidth={w} strokeLinecap="round" strokeDasharray={l.dash ? "12 12" : undefined} />
        {l.head === false ? null : <path d={`M ${ex - ux * h - uy * h * 0.6} ${ey - uy * h + ux * h * 0.6} L ${ex} ${ey} L ${ex - ux * h + uy * h * 0.6} ${ey - uy * h - ux * h * 0.6}`} fill="none" stroke={col} strokeWidth={w} strokeLinecap="round" strokeLinejoin="round" />}
      </g>,
    );
    if (l.label)
      out.push(
        <div key={`ll${i}`} data-box={p > 0.5 ? `link "${l.label}"` : undefined} style={{ position: "absolute", left: (x1 + x2) / 2 + (l.dx ?? 0), top: (y1 + y2) / 2 + (l.dy ?? -30), transform: "translate(-50%, -50%)", fontFamily: F.sans, fontWeight: 600, fontSize: l.lsize ?? 30, color: roleColor(th, l.lc ?? "muted"), opacity: seg(t, at + 0.2, 0.3), whiteSpace: "nowrap" }}>
          {l.label}
        </div>,
      );
  });

  items.forEach((it: any, i: number) => {
    const at = it.in ?? el.in;
    const io = vis(t, at, it.out);
    if (io <= 0) return;
    const col = roleColor(th, it.c ?? "ink");
    const lab = (cx: number, top: number) =>
      it.label ? (
        <div key={`b${i}`} data-box={io > 0.5 ? `icon label "${it.label}"` : undefined} style={{ position: "absolute", left: cx + (it.ldx ?? 0), top: top + (it.ldy ?? 0), transform: "translateX(-50%)", fontFamily: F.sans, fontWeight: 700, fontSize: it.lsize ?? 34, lineHeight: 1.2, color: roleColor(th, it.lc ?? it.c ?? "ink"), opacity: io * seg(t, (it.lin ?? at) + 0.25, 0.3), whiteSpace: "pre", textAlign: "center" }}>
          {it.label}
        </div>
      ) : null;

    if (it.name === "text") {
      const p = seg(t, at, 0.3);
      out.push(
        <div key={`t${i}`} data-box={io > 0.5 ? `text "${String(it.text).slice(0, 24)}"` : undefined} style={{ position: "absolute", left: it.x, top: it.y, transform: `translate(-50%, -50%) scale(${0.85 + 0.15 * back(p)})`, fontFamily: it.serif ? F.serif : it.mono ? F.mono : F.sans, fontWeight: it.weight ?? (it.serif ? 600 : 700), fontSize: it.size ?? 60, lineHeight: 1.12, color: col, opacity: io, whiteSpace: "pre", textAlign: "center" }}>
          {it.text}
        </div>,
      );
      return;
    }

    if (it.name === "dots") {
      const [cw, ch, gap, cols] = [it.cw ?? 6, it.ch ?? 6, it.gap ?? 3, it.cols ?? 20];
      const n: number = it.n;
      const k = Math.round(n * eo(seg(t, at, it.dur ?? 1.2)));
      const rows = Math.ceil(n / cols);
      const [W, H] = [cols * (cw + gap) - gap, rows * (ch + gap) - gap];
      let d = "";
      for (let q = 0; q < k; q++) {
        const [cx, cy] = [q % cols, Math.floor(q / cols)];
        d += `M${it.x + cx * (cw + gap)} ${it.up ? it.y - (cy + 1) * (ch + gap) + gap : it.y + cy * (ch + gap)}h${cw}v${ch}h${-cw}z`;
      }
      const top = it.up ? it.y - H : it.y;
      lines.push(<path key={`d${i}`} d={d} fill={col} opacity={io} />);
      out.push(<div key={`db${i}`} data-box={io > 0.5 ? `dots ${n}` : undefined} style={{ position: "absolute", left: it.x, top, width: W, height: H }} />);
      if (it.num)
        out.push(
          <div key={`dn${i}`} data-box={io > 0.5 ? `count ${n}` : undefined} style={{ position: "absolute", left: it.x + W / 2, top: top - (it.nsize ?? 90) * 1.25, transform: "translateX(-50%)", fontFamily: F.serif, fontWeight: 600, fontSize: it.nsize ?? 90, lineHeight: 1.1, color: col, opacity: io, whiteSpace: "nowrap", fontVariantNumeric: "tabular-nums" }}>
            {k.toLocaleString("en-US")}
          </div>,
        );
      const l = lab(it.x + W / 2, (it.up ? it.y : it.y + H) + 14);
      if (l) out.push(l);
      return;
    }

    const shapes = ICONS[it.name];
    if (!shapes) return;
    const s = it.s ?? 160;
    const sw = (Math.max(4.5, Math.min(8.5, 3.5 + s / 70)) * 100) / s;
    out.push(
      <div key={`i${i}`} data-box={io > 0.5 && !MARKS.has(it.name) && !it.nobox ? `icon ${it.name}` : undefined} style={{ position: "absolute", left: it.x - s / 2, top: it.y - s / 2, width: s, height: s, opacity: io }}>
        <svg width={s} height={s} viewBox="0 0 100 100" style={{ overflow: "visible" }}>
          {shapes.map((sh, j) => {
            const c = sh.role ? (sh.role === "muted" && it.c === "faint" ? th.faint : roleColor(th, sh.role)) : col;
            const p = eo(seg(t, at + j * (it.step ?? 0.05), it.dur ?? 0.5));
            if (sh.o) {
              const [x, y, r] = sh.o;
              return sh.fill ? <circle key={j} cx={x} cy={y} r={r * back(p)} fill={c} /> : <circle key={j} cx={x} cy={y} r={r} pathLength={1} fill={sh.soft ? c : "none"} fillOpacity={sh.soft ? 0.12 * p : 0} stroke={c} strokeWidth={sw} strokeDasharray="1 1" strokeDashoffset={1 - p} opacity={p > 0 ? 1 : 0} />;
            }
            const thin = sh.role === "muted" ? 0.55 : 1;
            return <path key={j} d={sh.d} pathLength={1} fill={sh.soft ? c : "none"} fillOpacity={sh.soft ? 0.12 * p : 0} stroke={c} strokeWidth={sw * thin * (MARKS.has(it.name) ? 1.5 : 1)} strokeLinecap="round" strokeLinejoin="round" strokeDasharray="1 1" strokeDashoffset={1 - p} opacity={p > 0 ? 1 : 0} />;
          })}
        </svg>
      </div>,
    );
    const l = lab(it.x, it.y + s / 2 + 8);
    if (l) out.push(l);
  });

  return (
    <div style={{ position: "absolute", left: 0, top: 0, width: 1920, height: 1080, opacity: o }}>
      <svg width={1920} height={1080} style={{ position: "absolute", left: 0, top: 0 }}>
        {lines}
      </svg>
      {out}
    </div>
  );
};
