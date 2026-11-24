/* eslint-disable @typescript-eslint/no-explicit-any */
import React from "react";
import { back, seg } from "../lib";
import { F } from "../theme";
import type { Ctx, El } from "./els";

// A square grid of letters and the recipes that turn it into one number (permanent, determinant).
//
//   { "t": "matrix", "in": "4", "out": "10", "x": 960, "y": 200, "cell": 120, "n": 3,
//     "picks": [ { "perm": [0, 1, 2], "in": "5:pick" }, … ],      one entry per row, in column perm[row];
//     "restAt": "9",                                               a pick stays lit until the next one, or until restAt
//     "signsAt": "8:signs",                                        the signs of all sums pulse here
//     "sums": [ { "label": "permanent", "mode": "perm", "y": 640, "in": "6:permanent" },
//               { "label": "determinant", "mode": "det", "y": 760, "in": "7" } ] }
//
// Every sum grows by one product per pick. In "det" mode the sign is the parity of the pick, worked out here,
// and the minus signs take the accent colour.
const LETTERS = "abcdefghijklmnopqrstuvwxyz";
const sign = (p: number[]) => {
  let inv = 0;
  for (let i = 0; i < p.length; i++) for (let j = i + 1; j < p.length; j++) if (p[i] > p[j]) inv++;
  return inv % 2 ? -1 : 1;
};

export const Matrix: React.FC<{ el: El; ctx: Ctx }> = ({ el, ctx }) => {
  const { t, th } = ctx;
  const o = seg(t, el.in, 0.35) * (el.out == null ? 1 : 1 - seg(t, el.out, 0.4));
  if (o <= 0) return null;
  const n: number = el.n ?? 3;
  const cell: number = el.cell ?? 120;
  const cx: number = el.x ?? 960;
  const x0 = cx - (n * cell) / 2;
  const y0: number = el.y ?? 220;
  const entry = (r: number, c: number) => String(el.entries ?? LETTERS)[r * n + c];
  const picks: any[] = el.picks ?? [];
  const rest: number = el.restAt ?? Infinity;
  let cur = -1;
  picks.forEach((p, i) => {
    if (t >= p.in) cur = i;
  });
  const lit = cur >= 0 && t < rest + 0.3 ? picks[cur] : null;
  const litP = lit ? seg(t, lit.in, 0.18) * (1 - seg(t, rest, 0.3)) : 0;
  const mid = (r: number, c: number) => [x0 + (c + 0.5) * cell, y0 + (r + 0.5) * cell];
  const pulse = el.signsAt != null ? Math.sin(Math.PI * seg(t, el.signsAt, 0.6)) : 0;
  const fs = cell * 0.58;
  const br = 18;
  return (
    <div style={{ position: "absolute", left: 0, top: 0, width: 1920, height: 1080, opacity: o, pointerEvents: "none" }}>
      <svg width={1920} height={1080} style={{ position: "absolute", left: 0, top: 0 }}>
        {[x0 - 12, x0 + n * cell + 12].map((bx, i) => (
          <path key={i} d={`M ${bx + (i ? -br : br)} ${y0} H ${bx} V ${y0 + n * cell} H ${bx + (i ? -br : br)}`} fill="none" stroke={th.ink} strokeWidth={4} strokeLinecap="round" strokeLinejoin="round" />
        ))}
        {lit ? <polyline points={lit.perm.map((c: number, r: number) => mid(r, c).join(",")).join(" ")} fill="none" stroke={th.mark} strokeWidth={3} strokeLinecap="round" strokeLinejoin="round" opacity={0.55 * litP} /> : null}
        {lit ? lit.perm.map((c: number, r: number) => <circle key={r} cx={mid(r, c)[0]} cy={mid(r, c)[1]} r={cell * 0.4 * back(seg(t, lit.in + r * 0.05, 0.2))} fill={th.bg} stroke={th.mark} strokeWidth={3} opacity={litP} />) : null}
      </svg>
      <div data-box="matrix grid" style={{ position: "absolute", left: x0, top: y0, width: n * cell, height: n * cell }} />
      {Array.from({ length: n * n }, (_, k) => {
        const [r, c] = [Math.floor(k / n), k % n];
        const on = lit && lit.perm[r] === c;
        const p = seg(t, el.in + k * 0.04, 0.3);
        return (
          <div key={k} style={{ position: "absolute", left: x0 + c * cell, top: y0 + r * cell, width: cell, height: cell, display: "flex", alignItems: "center", justifyContent: "center", fontFamily: F.serif, fontStyle: "italic", fontWeight: 500, fontSize: fs, color: on && litP > 0.5 ? th.mark : th.ink, opacity: p * (lit && !on ? 1 - 0.6 * litP : 1) }}>
            {entry(r, c)}
          </div>
        );
      })}
      {(el.sums ?? []).map((s: any, k: number) => {
        const so = seg(t, s.in, 0.35);
        if (so <= 0) return null;
        const size = s.size ?? el.ssize ?? 60;
        return (
          <div key={k} style={{ position: "absolute", left: 0, width: 1920, top: s.y, display: "flex", justifyContent: "center", opacity: so, whiteSpace: "nowrap" }}>
           <div data-box={`matrix sum ${k}`} style={{ display: "flex", alignItems: "baseline" }}>
            <span style={{ fontFamily: F.sans, fontWeight: 600, fontSize: size * 0.62, color: th.muted, marginRight: 22 }}>{s.label}</span>
            <span style={{ fontFamily: F.serif, fontSize: size, color: th.ink, marginRight: 18 }}>=</span>
            {picks.map((p, j) => {
              const neg = s.mode === "det" && sign(p.perm) < 0;
              const tp = seg(t, Math.max(p.in, s.in + 0.12 * j), 0.25);
              const now = j === cur && litP > 0.5;
              return (
                <span key={j} style={{ opacity: tp, display: "inline-flex", alignItems: "baseline" }}>
                  {j > 0 || neg ? <span style={{ fontFamily: F.serif, fontSize: size, color: neg ? th.mark : th.ink, margin: `0 ${size * 0.22}px`, display: "inline-block", transform: `scale(${1 + 0.6 * pulse})` }}>{neg ? "−" : "+"}</span> : null}
                  <span style={{ fontFamily: F.serif, fontStyle: "italic", fontWeight: 500, fontSize: size, letterSpacing: 2, color: now ? th.mark : th.ink }}>{p.perm.map((c: number, r: number) => entry(r, c)).join("")}</span>
                </span>
              );
            })}
           </div>
          </div>
        );
      })}
    </div>
  );
};
