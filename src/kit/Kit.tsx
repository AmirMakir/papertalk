import React, { useLayoutEffect, useMemo, useState } from "react";
import { AbsoluteFill, continueRender, delayRender, Html5Audio, staticFile, useCurrentFrame, type CalculateMetadataFunction } from "remotion";
import { Sfx, type SfxName } from "../sfx";
import { back, eio, eo, seg, useSentence } from "../lib";
import { EDGE_DARK, F, FPS, H, lift, themes, W, type Theme } from "../theme";
import { BACK, renderEl, Rich, SVG, vis, type Ctx, type El, type Paper, type Row } from "./els";
import { reach } from "./plot";

// A papertalk video from a storyboard: videos/<slug>/storyboard.json, resolved by
// scripts/make.mjs. With `check` set, frame k shows second check[k] and logs
// overlapping or cut-off text instead of playing sound.

type Cap = { text: string; start: number; end: number; line: number };
// One camera move: at second `in`, glide to centre (cx, cy) at zoom z. scripts/make.mjs works these out.
export type CamKey = { in: number; cx: number; cy: number; z: number };
export type KitProps = {
  sb: { paper: Paper; row?: Record<string, any> | null; tags?: [number, string][]; bar?: boolean; els: El[]; nocaps?: [number, number | null][] };
  caps?: Cap[];
  duration: number;
  audio?: string;
  sfx?: [SfxName, number, number][];
  theme?: "paper" | "night";
  captions?: boolean;
  check?: number[];
  cam?: CamKey[];
};

export const kitMetadata: CalculateMetadataFunction<KitProps> = ({ props }) => ({
  durationInFrames: props.check ? Math.max(1, props.check.length) : Math.max(30, Math.round(props.duration * FPS)),
  fps: FPS,
  width: W,
  height: H,
});

const Probe: React.FC<{ t: number; captions: boolean }> = ({ t, captions }) => {
  const frame = useCurrentFrame();
  const [handle] = useState(() => delayRender("papertalk: probe"));
  useLayoutEffect(() => {
    let live = true;
    document.fonts.ready.then(() => {
      if (!live) return;
      // rendering at --scale shrinks the page: measure in composition pixels
      const root = document.querySelector("[data-kit-root]")!.getBoundingClientRect();
      const k = root.width / W;
      const boxes = Array.from(document.querySelectorAll<HTMLElement>("[data-box]"))
        .map((e) => {
          let o = 1;
          for (let n: HTMLElement | null = e; n; n = n.parentElement) o *= parseFloat(getComputedStyle(n).opacity || "1");
          const q = e.getBoundingClientRect();
          const r = { left: (q.left - root.left) / k, right: (q.right - root.left) / k, top: (q.top - root.top) / k, bottom: (q.bottom - root.top) / k, width: q.width / k, height: q.height / k };
          return { e, name: e.dataset.box ?? "?", o, r };
        })
        .filter((b) => b.o > 0.4 && b.r.width > 2 && b.r.height > 2)
        // while the opening card is up it covers the picture: only its own text is on screen
        .filter((b, _, all) => b.name.startsWith("hero") || !all.some((x) => x.name.startsWith("hero")));
      const issues: string[] = [];
      for (let i = 0; i < boxes.length; i++)
        for (let j = i + 1; j < boxes.length; j++) {
          const a = boxes[i];
          const b = boxes[j];
          if (a.e.contains(b.e) || b.e.contains(a.e)) continue;
          const ix = Math.min(a.r.right, b.r.right) - Math.max(a.r.left, b.r.left);
          const iy = Math.min(a.r.bottom, b.r.bottom) - Math.max(a.r.top, b.r.top);
          if (ix > 4 && iy > 4 && ix * iy > 150) issues.push(`overlap: ${a.name} × ${b.name}`);
        }
      for (const b of boxes) {
        if (b.r.left < 16 || b.r.right > W - 16 || b.r.top < 16 || b.r.bottom > H - 16) issues.push(`off-frame: ${b.name}`);
        else if (captions && !b.name.startsWith("caption") && b.r.bottom > 952) issues.push(`over captions: ${b.name}`);
        if (b.name.startsWith("ERROR")) issues.push(b.name);
      }
      console.log(`PRIMERCHECK ${JSON.stringify({ t: Math.round(t * 100) / 100, issues })}`);
      // where everything visible sits right now: scripts/make.mjs turns this into the camera track
      const seen: number[][] = [];
      for (const e of Array.from(document.querySelectorAll<HTMLElement>("[data-box], [data-cam]"))) {
        const name = e.dataset.box ?? "";
        if (name.startsWith("caption") || name === "tag") continue;
        // 2 = must stay whole (the example sentence), 1 = text, better whole, 0 = lines and shapes, free to leave
        const whole = e.dataset.keep === "1" ? 2 : e.hasAttribute("data-box") ? 1 : 0;
        let o = 1;
        for (let n: Element | null = e; n; n = n.parentElement) o *= parseFloat(getComputedStyle(n).opacity || "1");
        const q = e.getBoundingClientRect();
        if (o > 0.4 && q.width > 4 && q.height > 4) seen.push([Math.round((q.left - root.left) / k), Math.round((q.top - root.top) / k), Math.round((q.right - root.left) / k), Math.round((q.bottom - root.top) / k), whole]);
      }
      for (let i = 0; i < seen.length || i === 0; i += 40) console.log(`PRIMERCAM ${JSON.stringify({ t: Math.round(t * 100) / 100, b: seen.slice(i, i + 40) })}`);
      continueRender(handle);
    });
    return () => {
      live = false;
    };
  }, [frame, t, captions, handle]);
  return null;
};

// ---- the camera ----
// The picture is one flat page. The camera glides over it and moves closer to whatever has just
// appeared, so the part being talked about is large. It never cuts.
const SAFE_TOP = 120; // under the source line and the section badge
const SAFE_BOTTOM = 940; // above the caption
const MID = (SAFE_TOP + SAFE_BOTTOM) / 2; // where the camera's centre lands on screen
const LEAD = 0.45; // the camera starts moving this long before the thing appears
const clamp = (v: number, a: number, b: number) => Math.max(a, Math.min(b, v));
const aim = (k: CamKey) => ({ cx: k.cx, cy: k.cy, z: k.z });
// A critically damped follow: the same keys always give the same path, frame by frame.
const useCamera = (keys: CamKey[], duration: number) =>
  useMemo(() => {
    const n = Math.ceil((duration + 2) * FPS);
    const out = new Float32Array(n * 5);
    const rest = { cx: W / 2, cy: MID, z: 1 };
    let target = keys.length && keys[0].in < 1.2 ? aim(keys[0]) : rest;
    const s = { ...target };
    const v = { cx: 0, cy: 0, z: 0 };
    const om = 2.8;
    const dt = 1 / (FPS * 2);
    let ki = -1;
    for (let f = 0; f < n; f++) {
      for (let sub = 0; sub < 2; sub++) {
        const t = f / FPS + sub * dt;
        while (ki + 1 < keys.length && t >= keys[ki + 1].in - LEAD) target = aim(keys[++ki]);
        for (const a of ["cx", "cy", "z"] as const) {
          v[a] += (om * om * (target[a] - s[a]) - 2 * om * v[a]) * dt;
          s[a] += v[a] * dt;
        }
      }
      out.set([s.cx, s.cy, s.z, v.cx, v.cy], f * 5);
    }
    return out;
  }, [keys, duration]);

// Paper tooth: a small tile of faint specks, the same on every frame.
const useGrain = (dark: boolean) =>
  useMemo(() => {
    const c = document.createElement("canvas");
    c.width = c.height = 192;
    const g = c.getContext("2d")!;
    const im = g.createImageData(192, 192);
    let s = 12345;
    for (let i = 0; i < 192 * 192; i++) {
      s = (Math.imul(s, 1664525) + 1013904223) | 0;
      const shade = dark ? 255 : 50 + ((s >>> 24) & 63);
      im.data[i * 4] = im.data[i * 4 + 1] = im.data[i * 4 + 2] = shade;
      im.data[i * 4 + 3] = Math.round((((s >>> 16) & 255) / 255) * (dark ? 12 : 20));
    }
    g.putImageData(im, 0, 0);
    return c.toDataURL();
  }, [dark]);

const NOCAM: CamKey[] = [];

// ---- the opening card ----
// { "t": "hero", "in": "1", "out": "2-0.3", "title": "Riemann Hypothesis", "lines": ["white line", "{mark:gold line}"], "lin": [cue, cue],
//   "curve": { "points": [[x, y], …], "c": "mark", "also": [{ "points": […], "c": "ink" }], "dots": [[x, y], …], "base": 0, "dur": 6, "note": "what the curve is" } }
//   ("c" colours the curve; "also" draws more curves on the same scale, for a video that compares two)
// The frame a muted feed shows first: a big serif title on black, a rule drawn under it and, when given,
// one curve from the video's own mathematics writing itself across the bottom, with dots landing on it.
const Hero: React.FC<{ el: El; t: number; th: Theme }> = ({ el, t, th }) => {
  const o = (el.in < 0.5 ? 1 : seg(t, el.in, 0.4)) * (el.out == null ? 1 : 1 - seg(t, el.out, 0.55));
  if (o <= 0) return null;
  const lines: string[] = el.lines ?? [];
  const lin: number[] = el.lin ?? [];
  const cv = el.curve;
  let curve: React.ReactNode = null;
  if (cv?.points?.length > 1) {
    const pts: number[][] = cv.points;
    const xs = pts.map((q) => q[0]);
    const ys = pts.map((q) => q[1]);
    const [xa, xb, ya, yb] = [Math.min(...xs), Math.max(...xs), Math.min(...ys), Math.max(...ys)];
    const box = { x: 130, y: cv.y ?? 690, w: W - 260, h: cv.h ?? 230 };
    const X = (v: number) => box.x + ((v - xa) / (xb - xa)) * box.w;
    const Y = (v: number) => box.y + box.h - ((v - ya) / (yb - ya)) * box.h;
    const px = pts.map((q) => [X(q[0]), Y(q[1])]);
    const at = cv.in ?? el.in + 0.3;
    const dur = cv.dur ?? 6;
    const p = seg(t, at, dur);
    const base = Y(cv.base ?? ya);
    curve = (
      <>
        <svg width={W} height={H} style={{ position: "absolute", left: 0, top: 0 }}>
          <line x1={box.x} y1={base} x2={box.x + box.w * eio(seg(t, at - 0.3, 0.9))} y2={base} stroke={th.faint} strokeWidth={2} />
          {(cv.lines ?? []).map((l: number[][], i: number) => {
            const lp = eio(seg(t, at - 0.2 + i * 0.15, 0.9));
            return <line key={`s${i}`} x1={X(l[0][0])} y1={Y(l[0][1])} x2={X(l[0][0]) + (X(l[1][0]) - X(l[0][0])) * lp} y2={Y(l[0][1]) + (Y(l[1][1]) - Y(l[0][1])) * lp} stroke={th.muted} strokeWidth={2.5} opacity={0.7} />;
          })}
          {(cv.also ?? []).map((c2: { points: number[][]; c?: string }, i: number) => (
            <path key={`a${i}`} d={c2.points.map((q, j) => `${j ? "L" : "M"} ${X(q[0]).toFixed(1)} ${Y(q[1]).toFixed(1)}`).join(" ")} pathLength={1} fill="none" stroke={c2.c === "mark" ? th.mark : c2.c === "muted" ? th.muted : th.ink} strokeWidth={4} strokeLinecap="round" strokeLinejoin="round" strokeDasharray="1 1" strokeDashoffset={1 - p} opacity={p > 0 ? 1 : 0} />
          ))}
          <path d={px.map((q, i) => `${i ? "L" : "M"} ${q[0].toFixed(1)} ${q[1].toFixed(1)}`).join(" ")} pathLength={1} fill="none" stroke={cv.c === "mark" ? th.mark : th.ink} strokeWidth={4} strokeLinecap="round" strokeLinejoin="round" strokeDasharray="1 1" strokeDashoffset={1 - p} opacity={p > 0 ? 1 : 0} />
          {(cv.dots ?? []).map((q: number[], i: number) => {
            const c = [X(q[0]), Y(q[1])];
            const land = at + dur * reach(px, c);
            const dp = seg(t, land, 0.3);
            const ring = seg(t, land, 0.7);
            return dp > 0 ? (
              <g key={i}>
                {ring < 1 ? <circle cx={c[0]} cy={c[1]} r={12 + 30 * eo(ring)} fill="none" stroke={th.mark} strokeWidth={3} opacity={0.7 * (1 - ring)} /> : null}
                <circle cx={c[0]} cy={c[1]} r={12 * back(dp)} fill={th.mark} />
              </g>
            ) : null;
          })}
        </svg>
        {cv.note ? <div style={{ position: "absolute", left: box.x, top: base + 26, fontFamily: F.mono, fontSize: 24, color: th.muted, opacity: seg(t, at + 0.6, 0.5), whiteSpace: "nowrap" }}>{cv.note}</div> : null}
      </>
    );
  }
  const tp = el.in < 0.5 ? 1 : seg(t, el.in, 0.5);
  return (
    <AbsoluteFill style={{ opacity: o, background: th.bg }}>
      {curve}
      <div style={{ position: "absolute", left: 0, right: 0, top: el.y ?? 150, display: "flex", flexDirection: "column", alignItems: "center", textAlign: "center" }}>
        <div data-box="hero title" style={{ fontFamily: F.serif, fontWeight: 600, fontSize: el.size ?? 170, lineHeight: 1.05, color: th.ink, letterSpacing: -2, opacity: tp, whiteSpace: "nowrap" }}>{el.title}</div>
        <div style={{ height: 4, width: 420, marginTop: 26, marginBottom: 34, background: th.mark, borderRadius: 2, transform: `scaleX(${el.in < 0.5 ? eio(seg(t, 0, 0.9)) * 0.5 + 0.5 : eio(seg(t, el.in + 0.2, 0.8))})` }} />
        {lines.map((line, i) => {
          const p = eo(seg(t, lin[i] ?? el.in + 0.5 + i * 0.9, 0.5));
          return (
            <div key={i} data-box={p > 0.4 ? `hero line ${i}` : undefined} style={{ fontFamily: F.sans, fontWeight: 600, fontSize: el.lsize ?? 52, lineHeight: 1.34, color: th.ink, opacity: p, transform: `translateY(${(1 - p) * 14}px)`, whiteSpace: "nowrap" }}>
              <Rich text={line} th={th} />
            </div>
          );
        })}
      </div>
    </AbsoluteFill>
  );
};
// When the camera is close, parts of the picture leave the frame: they dissolve under the source
// line, above the caption and at the sides instead of being cut. At rest the sides are not touched.
const edge = (z: number) => {
  const side = 56 * clamp((z - 1) / 0.18, 0, 1);
  return `linear-gradient(to bottom, transparent 104px, #000 ${SAFE_TOP + 22}px, #000 ${SAFE_BOTTOM}px, transparent ${SAFE_BOTTOM + 36}px), linear-gradient(to right, transparent 0px, #000 ${side.toFixed(1)}px, #000 ${(W - side).toFixed(1)}px, transparent ${W}px)`;
};

export const Kit: React.FC<KitProps> = ({ sb, caps = [], audio, sfx = [], theme = "night", captions = true, check, cam = NOCAM, duration }) => {
  const frame = useCurrentFrame();
  const track = useCamera(cam, duration);
  const grain = useGrain(themes[theme].dark);
  const t = check ? (check[Math.min(frame, check.length - 1)] ?? 0) : frame / FPS;
  const th = themes[theme];
  const rs = sb.row ?? null;
  const sent0 = useSentence(rs?.text ?? "·", F.serif, 500, rs?.cx ?? W / 2, rs?.width ?? 1740, rs?.size ?? 94);
  // other questions in the same frame: row.alts = [{ text, in, out }] (up to three; row.alt = one)
  const alts: { text: string; in: number; out?: number | null }[] = rs?.alts ?? (rs?.alt ? [rs.alt] : []);
  const sA = useSentence(alts[0]?.text ?? "·", F.serif, 500, rs?.cx ?? W / 2, rs?.width ?? 1740, rs?.size ?? 94);
  const sB = useSentence(alts[1]?.text ?? "·", F.serif, 500, rs?.cx ?? W / 2, rs?.width ?? 1740, rs?.size ?? 94);
  const sC = useSentence(alts[2]?.text ?? "·", F.serif, 500, rs?.cx ?? W / 2, rs?.width ?? 1740, rs?.size ?? 94);
  let ai = -1;
  alts.forEach((a, i) => {
    if (t >= a.in && (a.out == null || t < a.out)) ai = i;
  });
  const alt = ai >= 0 ? alts[ai] : null;
  const altOn = !!alt;
  const sent1 = sA && sB && sC ? [sA, sB, sC][Math.max(0, ai)] : null;
  const sent = altOn ? sent1 : sent0;
  const altFade = Math.min(1, ...alts.flatMap((a) => (a.out != null ? [a.in, a.out] : [a.in])).map((e) => Math.abs(t - e) / 0.3));
  const els = sb.els;

  // the example row and what the modifiers do to it
  let row: Row | null = null;
  let rowO = 0;
  if (rs && sent0 && sent1 && sent) {
    const top = rs.y ?? 520;
    const n = sent.boxes.length;
    const dx = new Array(n).fill(0);
    const dy = new Array(n).fill(0);
    for (const e of els)
      if (e.t === "swap") {
        const sw = eio(seg(t, e.in - 0.2, 0.6)) - (e.out != null ? eio(seg(t, e.out - 0.1, 0.6)) : 0);
        const [a, b] = [e.a, e.b];
        dx[a] += (sent.boxes[b].cx - sent.boxes[a].cx) * sw;
        dx[b] += (sent.boxes[a].cx - sent.boxes[b].cx) * sw;
        dy[a] -= Math.sin(Math.PI * sw) * 44;
        dy[b] += Math.sin(Math.PI * sw) * 44;
      }
    row = { boxes: sent.boxes, size: sent.size, top, bottom: top + sent.size, arcY: top + sent.size * 0.1, dx, dy };
    const shows: [number, number | null][] = rs.show ?? [[rs.in ?? 0, null]];
    rowO = Math.max(0, ...shows.map(([a, b]) => vis(t, a, b, 0.4, 0.4)));
  }
  const ctx: Ctx = { t, th, row, paper: sb.paper, dip: altFade, check: !!check };
  // the camera now; the check measures the page as drawn, so it looks straight on
  const ci = Math.min(frame, track.length / 5 - 1) * 5;
  const [cx, cy, cz, cvx, cvy] = check ? [W / 2, MID, 1, 0, 0] : [track[ci], track[ci + 1], track[ci + 2], track[ci + 3], track[ci + 4]];
  // the page leans a little into a move and is flat when it rests
  const ry = clamp(-cvx * 0.0075, -3.5, 3.5);
  const rx = clamp(cvy * 0.0075, -3, 3);
  // the dots are further away than the picture: they move and grow less
  const DEPTH = 0.45;
  const dz = 1 + (cz - 1) * DEPTH;
  const dcx = W / 2 + (cx - W / 2) * DEPTH;
  const dcy = MID + (cy - MID) * DEPTH;
  const tag = [...(sb.tags ?? [])].reverse().find(([at]) => t >= at);
  const nocap = (sb.nocaps ?? []).some(([a, b]) => t >= a && (b == null || t < b));
  let cap: Cap | null = null;
  for (const c of caps) if (t >= c.start - 0.08) cap = c;
  if (cap && t > cap.end + 0.7) cap = null;

  return (
    <AbsoluteFill data-kit-root style={{ background: th.bg, overflow: "hidden" }}>
      {/* the page: light from above, dots that sit a little behind the picture, paper tooth */}
      {th.dark ? null : <AbsoluteFill style={{ background: "radial-gradient(120% 90% at 50% 36%, rgba(255,255,255,0.6) 0%, rgba(255,255,255,0) 62%)" }} />}
      <AbsoluteFill style={{ backgroundImage: `radial-gradient(circle, ${th.dot} ${2 * dz}px, transparent ${2.6 * dz}px)`, backgroundSize: `${48 * dz}px ${48 * dz}px`, backgroundPosition: `${24 * dz + W / 2 - dcx * dz}px ${24 * dz + MID - dcy * dz}px` }} />
      {th.dark ? null : <AbsoluteFill style={{ backgroundImage: `url(${grain})`, backgroundSize: "192px 192px" }} />}

      <AbsoluteFill style={{ perspective: 2600, perspectiveOrigin: `50% ${MID}px`, ...(cam.length ? { maskImage: edge(cz), WebkitMaskImage: edge(cz), maskComposite: "intersect", WebkitMaskComposite: "source-in" } : {}) }}>
      <AbsoluteFill style={{ transform: `rotateX(${rx}deg) rotateY(${ry}deg)`, transformOrigin: `50% ${MID}px` }}>
      <div style={{ position: "absolute", left: 0, top: 0, width: W, height: H, transformOrigin: "0 0", transform: `translate(${W / 2 - cx * cz}px, ${MID - cy * cz}px) scale(${cz})` }}>
      {row && rowO > 0 ? (
        <div style={{ position: "absolute", inset: 0, opacity: rowO }}>
          {els.filter((e) => BACK[e.t]).map((e, i) => {
            const Comp = BACK[e.t];
            return <Comp key={`b${i}`} el={e} ctx={ctx} />;
          })}
          <svg width={W} height={H} style={{ position: "absolute", left: 0, top: 0 }}>
            {els.filter((e) => SVG[e.t]).map((e, i) => {
              const Comp = SVG[e.t];
              return <Comp key={`s${i}`} el={e} ctx={ctx} />;
            })}
          </svg>
          {/* the example sentence counts as one thing for the camera: it is never cut mid-word */}
          <div data-cam="row" data-keep="1" style={{ position: "absolute", left: row.boxes[0].x, top: row.top, width: row.boxes[row.boxes.length - 1].x + row.boxes[row.boxes.length - 1].w - row.boxes[0].x, height: row.size }} />
          {row.boxes.map((b, i) => {
            const at: number = alt ? alt.in : (rs!.words?.[i] ?? rs!.in ?? 0);
            const p = seg(t, at - 0.06, 0.28) * altFade;
            let dim = 1;
            for (const e of els) if (e.t === "dim" && !(e.keep ?? []).includes(i)) dim *= 1 - 0.72 * vis(t, e.in, e.out);
            const rep = els.find((e) => e.t === "replace" && e.w === i && t >= e.in - 0.15 && (e.out == null || t < e.out + 0.15));
            const fo = rep && rep.out != null ? seg(t, rep.out - 0.15, 0.3) : 0;
            const flip = rep ? Math.abs(Math.cos(Math.PI * (fo > 0 ? fo : seg(t, rep.in - 0.15, 0.3)))) : 1;
            const text = rep && t >= rep.in && (rep.out == null || t < rep.out) ? rep.text : b.text;
            const marked = els.some((e) => e.t === "mark" && e.w === i && t > e.in && (e.out == null || t < e.out));
            return (
              <div
                key={`w${i}`}
                data-box={p > 0.5 ? `row word ${i}` : undefined}
                style={{
                  position: "absolute",
                  left: b.x + row!.dx[i] + (rep ? b.w / 2 : 0),
                  top: row!.top + (1 - eo(p)) * 16 + row!.dy[i],
                  transform: rep ? `translateX(-50%) scaleY(${flip})` : undefined,
                  opacity: p * dim,
                  fontFamily: F.serif,
                  fontWeight: 500,
                  fontSize: row!.size,
                  lineHeight: `${row!.size}px`,
                  color: rep ? roleText(th, rep.c) : marked && th.dark ? th.markInk : th.ink,
                  whiteSpace: "nowrap",
                }}
              >
                {text}
              </div>
            );
          })}
        </div>
      ) : null}

      {els.map((e, i) => {
        const anchored = row && (["tokens", "values", "strike"].includes(e.t) || (e.t === "label" && (e.over != null || e.under != null || e.lane != null)));
        const node = renderEl(e, ctx);
        return anchored ? (
          <div key={`f${i}`} style={{ position: "absolute", inset: 0, opacity: rowO }}>
            {node}
          </div>
        ) : (
          <React.Fragment key={`f${i}`}>{node}</React.Fragment>
        );
      })}

      </div>
      </AbsoluteFill>
      </AbsoluteFill>

      {/* fixed to the screen: darker corners, where the source is, the section, the caption */}
      {th.dark ? null : <AbsoluteFill style={{ background: "radial-gradient(ellipse 90% 90% at 50% 48%, rgba(74,58,28,0) 60%, rgba(74,58,28,0.13) 100%)" }} />}
      {/* the source line and the tag badge at the top: only with "bar": true in the storyboard */}
      {sb.bar ? <div style={{ position: "absolute", left: 64, top: 62, fontFamily: F.mono, fontSize: 32, color: th.muted }}>{sb.paper.id}</div> : null}
      {sb.bar && tag && tag[1] ? (
        <div data-box="tag" style={{ position: "absolute", right: 64, top: 50, opacity: eo(seg(t, tag[0], 0.35)), fontFamily: F.mono, fontSize: 34, fontWeight: 700, color: th.ink, border: th.dark ? `2px solid ${EDGE_DARK}` : `3px solid ${th.ink}`, borderRadius: 12, padding: "8px 18px", background: th.card, boxShadow: lift(th, 0.7) }}>
          {tag[1]}
        </div>
      ) : null}
      {captions && cap && !nocap ? (
        <div style={{ position: "absolute", left: 0, right: 0, top: 962, display: "flex", justifyContent: "center" }}>
          <div data-box="caption" style={{ fontFamily: F.body, fontWeight: 600, fontSize: 48, lineHeight: 1.2, color: th.ink, opacity: seg(t, cap.start - 0.08, 0.14), background: th.dark ? "transparent" : th.card, boxShadow: th.dark ? undefined : lift(th, 0.8), textShadow: th.dark ? "0 2px 14px rgba(0,0,0,0.95), 0 0 3px rgba(0,0,0,0.9)" : undefined, padding: "8px 28px", borderRadius: 18, whiteSpace: "nowrap" }}>
            {cap.text}
          </div>
        </div>
      ) : null}
      {els.filter((e) => e.t === "hero").map((e, i) => (
        <Hero key={`h${i}`} el={e} t={t} th={th} />
      ))}
      {!check && audio ? <Html5Audio src={staticFile(audio)} /> : null}
      {!check ? sfx.map(([name, at, volume], i) => <Sfx key={`x${i}`} name={name} at={at} volume={volume} />) : null}
      {check ? <div style={{ position: "absolute", left: 0, top: 0, background: "#000", color: "#fff", fontFamily: F.mono, fontSize: 60, padding: "2px 16px" }}>{Math.round(t * 100) / 100}s</div> : null}
      {check && sent0 && sent1 ? <Probe t={t} captions={captions && !nocap} /> : null}
    </AbsoluteFill>
  );
};

const roleText = (th: (typeof themes)["paper"], c?: string) => (c ? ((th as unknown as Record<string, string>)[c] ?? c) : th.pen);
