/* eslint-disable @typescript-eslint/no-explicit-any */
import React from "react";
import { eio, eo, lerp, seg } from "../lib";
import { F } from "../theme";
import { roleColor } from "./tex";
import type { Ctx, El } from "./els";

// Papers as objects: a page with its real title set in type, lines of text as bars, and a stack behind it as thick
// as the paper is long. A sheet can travel: from the middle of the frame to a corner, and back.
//
//   { "t": "sheets", "in": "8", "out": "31",
//     "items": [ { "x": 560, "y": 520, "w": 420, "c": "mark", "title": "VP ≠ VNP\nover every field", "by": "Claude (Anthropic)",
//                  "pages": 70, "tilt": -4, "in": "8", "label": "Claude",
//                  "moves": [ { "in": "9-0.4", "x": 130, "y": 130, "w": 110, "tilt": 0, "dur": 0.9 } ] } ] }
//
// x, y are the centre on the 1920×1080 page, w the width (the height is 1.32 w). Below 220 wide a sheet is an icon:
// bars only. `pages` sets how many sheets show behind (one per ten pages, at most eight).

const vis = (t: number, a: number, b?: number | null, fi = 0.4, fo = 0.35) => seg(t, a, fi) * (b == null ? 1 : 1 - seg(t, b, fo));
const BARS = [1, 0.96, 0.9, 0.98, 0.62, -1, 0.92, 0.86, 0.5, -2, 1, 0.94, 0.97, 0.55]; // -1 opens the indented block, -2 closes it

export const Sheets: React.FC<{ el: El; ctx: Ctx }> = ({ el, ctx }) => {
  const { t, th } = ctx;
  const o = vis(t, el.in, el.out, 0.2);
  if (o <= 0) return null;
  return (
    <div style={{ position: "absolute", left: 0, top: 0, width: 1920, height: 1080, opacity: o }}>
      {(el.items ?? []).map((it: any, i: number) => {
        const at = it.in ?? el.in;
        const io = vis(t, at, it.out);
        if (io <= 0) return null;
        let [x, y, w, tilt] = [it.x, it.y, it.w ?? 400, it.tilt ?? 0];
        for (const k of it.moves ?? []) {
          const p = eio(seg(t, k.in, k.dur ?? 0.9));
          [x, y, w, tilt] = [lerp(x, k.x ?? x, p), lerp(y, k.y ?? y, p), lerp(w, k.w ?? w, p), lerp(tilt, k.tilt ?? tilt, p)];
        }
        const h = w * 1.32;
        const k = w / 400;
        const col = roleColor(th, it.c ?? "ink");
        const enter = eo(seg(t, at, 0.6));
        const float = it.still ? 0 : Math.sin(t * 0.7 + i * 1.9) * 3 * Math.min(1, k * 1.4);
        const depth = Math.max(1, Math.min(8, it.pages ? Math.round(it.pages / 10) : (it.depth ?? 2)));
        const big = w >= 220;
        const m = 38 * k;
        const lines = String(it.title ?? "").split("\n");
        const ts = (it.tsize ?? 36) * k;
        let by = m + 6 * k + (big ? lines.length * ts * 1.16 + 16 * k + (it.by ? 30 * k : 0) + 18 * k : 34 * k);
        const bh = big ? 7 * k : Math.max(4, 12 * k);
        const gap = big ? 15 * k : Math.max(8, 26 * k);
        let indent = 0;
        const bars: React.ReactNode[] = [];
        (big ? BARS : [1, 0.9, 0.97, 0.6]).forEach((f, j) => {
          if (f === -1) { indent = 26 * k; by += 8 * k; return; }
          if (f === -2) { indent = 0; by += 8 * k; return; }
          if (by + bh > h - m) return;
          const p = eo(seg(t, at + 0.25 + j * 0.035, 0.4));
          bars.push(<div key={j} style={{ position: "absolute", left: m + indent, top: by, width: (w - 2 * m - indent) * f * p, height: bh, borderRadius: bh / 2, background: indent ? col : th.faint, opacity: indent ? 0.55 : 0.9 }} />);
          by += gap;
        });
        return (
          <React.Fragment key={i}>
            <div data-box={io > 0.5 ? `sheet ${String(it.title ?? it.label ?? i).slice(0, 16)}` : undefined} style={{ position: "absolute", left: x - w / 2, top: y - h / 2 + (1 - enter) * 34 + float, width: w, height: h, opacity: io, transform: `rotate(${tilt}deg)` }}>
              {Array.from({ length: depth }, (_, j) => depth - j).map((j) => (
                <div key={`b${j}`} style={{ position: "absolute", left: j * 6 * Math.max(k, 0.5), top: j * 6 * Math.max(k, 0.5), width: w, height: h, borderRadius: 8 * k + 2, background: "#060607", border: `${Math.max(1.5, 1.5 * k)}px solid ${col}`, opacity: 0.16 + 0.34 / (j + 0.4), boxSizing: "border-box" }} />
              ))}
              <div style={{ position: "absolute", left: 0, top: 0, width: w, height: h, borderRadius: 8 * k + 2, background: "#0D0D0F", border: `${Math.max(2.5, 3 * k)}px solid ${col}`, boxSizing: "border-box", overflow: "hidden" }}>
                {big ? (
                  <div style={{ position: "absolute", left: m, top: m, right: m }}>
                    {lines.map((l, j) => (
                      <div key={j} style={{ fontFamily: F.serif, fontWeight: 600, fontSize: ts, lineHeight: 1.16, color: col, whiteSpace: "nowrap", opacity: seg(t, at + 0.15 + j * 0.1, 0.4) }}>{l}</div>
                    ))}
                    <div style={{ height: Math.max(2, 3 * k), width: 64 * k * eo(seg(t, at + 0.3, 0.5)), background: col, marginTop: 14 * k, borderRadius: 2 }} />
                    {it.by ? <div style={{ fontFamily: F.sans, fontWeight: 500, fontSize: 17 * k, color: th.muted, marginTop: 12 * k, whiteSpace: "nowrap", opacity: seg(t, at + 0.4, 0.4) }}>{it.by}</div> : null}
                  </div>
                ) : (
                  <>
                    <div style={{ position: "absolute", left: m, top: m * 0.9, width: (w - 2 * m) * 0.7, height: Math.max(5, 14 * k), borderRadius: 4, background: col }} />
                  </>
                )}
                {bars}
              </div>
            </div>
            {it.label ? (
              <div data-box={io > 0.5 ? `sheet label "${it.label}"` : undefined} style={{ position: "absolute", left: x + (it.ldx ?? 0), top: y + h / 2 + depth * 6 * Math.max(k, 0.5) + 14 + (it.ldy ?? 0), transform: "translateX(-50%)", fontFamily: F.sans, fontWeight: 700, fontSize: it.lsize ?? Math.max(26, 40 * Math.min(1, k * 1.6)), color: roleColor(th, it.lc ?? it.c ?? "ink"), opacity: io * seg(t, (it.lin ?? at) + 0.3, 0.3) * (it.labelOut == null ? 1 : 1 - seg(t, it.labelOut, 0.3)), whiteSpace: "pre", textAlign: "center" }}>
                {it.label}
              </div>
            ) : null}
          </React.Fragment>
        );
      })}
    </div>
  );
};
