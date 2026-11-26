#!/usr/bin/env node
// Storyboard → video.
//   node scripts/make.mjs <slug> check        resolve cues, render key moments small,
//                                                     report overlaps and cut-off text, write contact sheets
//   node scripts/make.mjs <slug> render       the full video → out/<slug>.mp4
//   node scripts/make.mjs <slug> still <sec>  one frame → out/<slug>-<sec>.png
// Cues: "9" line start, "9$" line end, "9:key" first "key" in line 9, "9:key#2" the
// second one, "B4" block 4 start, any of them with an offset: "9:key+0.3", "9$-0.2".
import crypto from "node:crypto";
import fs from "node:fs";
import path from "node:path";
import { spawnSync } from "node:child_process";

const ROOT = path.resolve(path.dirname(new URL(import.meta.url).pathname), "..");
// videos/, out/ and .env live in the working folder: the repo itself, or ~/papertalk for the plugin
const HOME = process.env.PAPERTALK_HOME || ROOT;

const [slug, cmd = "check", arg] = process.argv.slice(2);
const DIR = path.join(HOME, "videos", slug);
const tm = JSON.parse(fs.readFileSync(path.join(DIR, "timing.json"), "utf8"));
const sb0 = JSON.parse(fs.readFileSync(path.join(DIR, "storyboard.json"), "utf8").replace(/^\s*\/\/.*$/gm, ""));
// an svg element may point at a file next to the storyboard; inline it
for (const el of sb0.els ?? []) if (el.t === "svg" && el.src && !el.markup) el.markup = fs.readFileSync(path.join(DIR, el.src), "utf8");
const norm = (s) => String(s).toLowerCase().replace(/[^a-z0-9]/g, "");
const errors = [];
const r2 = (v) => Math.round(v * 100) / 100;

function cue(v, where) {
  if (v == null || typeof v === "number") return v;
  let s = String(v).trim();
  let off = 0;
  const mo = /([+-](?:\d+\.?\d*|\.\d+))$/.exec(s);
  if (mo && mo.index > 0) {
    off = parseFloat(mo[1]);
    s = s.slice(0, mo.index);
  }
  const fail = (m) => (errors.push(`${where}: ${m}`), 0);
  let t;
  const mb = /^[Bb](\d+)$/.exec(s);
  if (mb) {
    const b = tm.blocks.find((x) => x.id === +mb[1]);
    if (!b) return fail(`no block ${mb[1]}`);
    t = b.start;
  } else {
    const end = s.endsWith("$");
    if (end) s = s.slice(0, -1);
    const i = s.indexOf(":");
    const ln = i < 0 ? s : s.slice(0, i);
    const wspec = i < 0 ? "" : s.slice(i + 1);
    const L = tm.lines.find((l) => l.line === +ln);
    if (!L) return fail(`no line "${ln}"`);
    if (!wspec) t = end ? L.end : L.start;
    else {
      const [w, occ] = wspec.split("#");
      const hits = tm.words.filter((x) => x.line === L.line && norm(x.text) === norm(w));
      const h = hits[(+occ || 1) - 1];
      if (!h) return fail(`no "${w}"${occ ? `#${occ}` : ""} in line ${ln}: ${L.text}`);
      t = end ? h.end : h.start;
    }
  }
  return r2(t + off);
}

// word indices may be given as the word itself: "w": "it"
const rowToks = sb0.row ? sb0.row.text.split(" ") : [];
const widx = (v, where) => {
  if (typeof v !== "string" || v === "all") return v;
  const [w, occ] = v.split("#");
  const hits = rowToks.map((x, i) => [norm(x), i]).filter(([x]) => x === norm(w));
  if (!hits[(+occ || 1) - 1]) {
    errors.push(`${where}: no word "${v}" in the row`);
    return 0;
  }
  return hits[(+occ || 1) - 1][1];
};
const WKEYS = new Set(["w", "a", "b", "from", "under"]);
const WARR = new Set(["to", "words", "except", "keep"]);
const isCue = (k) => k === "in" || k === "out" || /(In|Out|At)$/.test(k) || ["gin", "nin", "lin"].includes(k);
function walk(o, where, plain = false) {
  if (Array.isArray(o)) return o.map((x, i) => walk(x, `${where}[${i}]`, plain));
  if (!o || typeof o !== "object") return o;
  const r = {};
  for (const [k, v] of Object.entries(o)) {
    const at = `${where}.${k}`;
    if (isCue(k)) r[k] = Array.isArray(v) ? v.map((x, i) => cue(x, `${at}[${i}]`)) : cue(v, at);
    else if (k === "ins") r[k] = v.map((x, i) => cue(x, `${at}[${i}]`));
    else if (k === "show") r[k] = v.map(([a, b], i) => [cue(a, `${at}[${i}]`), b == null ? null : cue(b, `${at}[${i}]`)]);
    else if (WKEYS.has(k) && !plain) r[k] = widx(v, at);
    else if (k === "over") r[k] = Array.isArray(v) ? v.map((x) => widx(x, at)) : widx(v, at);
    else if (WARR.has(k) && Array.isArray(v)) r[k] = v.map((x) => widx(x, at));
    else r[k] = walk(v, at, plain || k === "edges" || k === "nodes" || k === "segs");
  }
  return r;
}

const sb = { paper: sb0.paper, row: null, tags: [], bar: sb0.bar ?? false, els: [], nocaps: [] };
sb.tags = (sb0.tags ?? []).map(([c, text], i) => [cue(c, `tags[${i}]`), text]);
sb.nocaps = (sb0.nocaps ?? []).map(([a, b], i) => [cue(a, `nocaps[${i}]`), b == null ? null : cue(b, `nocaps[${i}]`)]);
if (sb0.row) {
  sb.row = walk(sb0.row, "row");
  if (sb0.row.line != null) {
    const ws = tm.words.filter((w) => w.line === sb0.row.line);
    let j = 0;
    sb.row.words = rowToks.map((tok) => {
      const k = ws.findIndex((w, i) => i >= j && norm(w.text) === norm(tok));
      if (k < 0) return sb.row.in ?? ws[0]?.start ?? 0;
      j = k + 1;
      return ws[k].start;
    });
    sb.row.in ??= sb.row.words[0];
  }
}
sb.els = (sb0.els ?? []).map((e, i) => {
  const el = walk(e, `els[${i}] ${e.t}`);
  if (el.in == null) {
    const subs = [...(el.items ?? []), ...(el.parts ?? []), ...(el.steps ?? []), ...(el.nodes ?? [])].map((x) => x.in).filter((x) => x != null);
    el.in = subs.length ? Math.min(...subs) : el.ins?.[0];
    if (el.in == null) errors.push(`els[${i}] ${e.t}: no "in"`);
  }
  return el;
});
if (errors.length) {
  console.log(`✗ ${errors.length} cue problem(s):\n  ${errors.join("\n  ")}`);
  process.exit(1);
}

// sounds, from the element types
const SND = { mark: "pop", arcs: "whoosh", tokens: "pop", label: "pop", title: "whoosh", bars: "whoosh", table: "pop", cards: "whoosh", end: "pop", boxes: "tick", swap: "whoosh", replace: "whoosh", strike: "slap" };
const VOL = { pop: 0.12, whoosh: 0.12, tick: 0.1, ding: 0.12, buzz: 0.06, slap: 0.12, click: 0.16, thud: 0.3 };
const snd = [];
const add = (name, at) => name && at != null && snd.push([name, r2(at), VOL[name] ?? 0.1]);
for (const el of sb.els) {
  if (el.sfx === false) continue;
  add(typeof el.sfx === "string" ? el.sfx : SND[el.t], el.in);
  for (const it of el.items ?? []) if (it.in != null && it.in !== el.in) add(el.t === "grid" || el.t === "stack" || el.t === "bars" ? "tick" : "pop", it.in);
  for (const it of el.items ?? []) if (it.hlIn != null) add("ding", it.hlIn);
  for (const pt of el.parts ?? []) if (pt.in !== el.in) add("tick", pt.in);
  for (const st of (el.steps ?? []).slice(1)) add("tick", st.in);
  for (const n of el.nodes ?? []) if (n.in != null && n.in !== el.in) add("pop", n.in);
  for (const e of el.edges ?? []) add("whoosh", e.in);
  if (el.warn) add("buzz", el.warn.in);
  if (el.crossIn != null) add("buzz", el.crossIn);
  if (el.t === "title" && el.hl) add("ding", el.hlIn ?? (el.ins ? el.ins[el.ins.length - 1] + 0.1 : null));
  if (el.t === "clip") add("whoosh", el.in);
  if (el.t === "terminal") for (const l of el.lines ?? []) add(l.kind === "ok" ? "ding" : "tick", l.in);
  if (el.t === "plot") {
    for (const c of el.curves ?? []) add("whoosh", c.in ?? el.in);
    for (const l of el.lines ?? []) add("whoosh", l.in ?? el.in);
    // a dot with "on" lands when its curve's pen reaches it (the same sum as reach() in src/kit/plot.tsx)
    const px = (q) => [((q[0] - el.xr[0]) / (el.xr[1] - el.xr[0])) * el.w, -((q[1] - el.yr[0]) / (el.yr[1] - el.yr[0])) * el.h];
    for (const d of el.dots ?? []) {
      const c = d.on != null ? el.curves?.[d.on] : null;
      if (!c) { add("pop", d.in ?? el.in); continue; }
      const pts = c.points.map(px);
      const [tx, ty] = px([d.x, d.y]);
      let total = 0, best = 0, bd = Infinity;
      const cum = [0];
      for (let i = 1; i < pts.length; i++) cum.push((total += Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1])));
      pts.forEach((q, i) => { const dd = Math.hypot(q[0] - tx, q[1] - ty); if (dd < bd) [bd, best] = [dd, i]; });
      add("pop", (c.in ?? el.in) + (c.dur ?? 1.4) * (total ? cum[best] / total : 0));
    }
  }
  if (el.t === "hero" && el.curve) add("whoosh", el.curve.in ?? el.in + 0.3);
  if (el.t === "icons") for (const l of el.links ?? []) add("whoosh", l.in ?? el.in);
  if (el.t === "sheets") for (const it of el.items ?? []) for (const k of it.moves ?? []) add("whoosh", k.in);
  if (el.t === "geo") {
    for (const sg of el.segs ?? []) add("whoosh", sg.in ?? el.in);
    for (const pt of Object.values(el.points ?? {})) { add("pop", pt.in ?? el.in); for (const mv of pt.path ?? []) add("whoosh", mv.in); }
    for (const k of el.warp ?? []) add("whoosh", k.in);
  }
  if (el.t === "matrix") for (const p of el.picks ?? []) add("tick", p.in);
  if (el.t === "svg") {
    for (const s of el.steps ?? []) add(s.how === "draw" || !s.how ? "whoosh" : "pop", s.in);
    for (const f of el.flows ?? []) add("tick", f.in);
  }
  if (el.t === "tower") {
    for (const a of el.ins ?? []) add("whoosh", a);
    for (const w of el.reflows ?? []) add("whoosh", w.in);
    (el.answer ?? []).forEach((s, i) => s.text && add(i ? "ding" : "pop", s.in));
    if (el.band) add("pop", el.band.in);
    if (el.off) add("buzz", el.off.in);
    if (el.growIn != null) add("whoosh", el.growIn);
    for (const b of el.bubbles ?? []) add("pop", b.in);
    (el.lens?.stops ?? []).forEach((s, i, arr) => {
      const p = arr[i - 1];
      if (s.hide) return;
      if (!p || p.hide) add("pop", s.in);
      else if (p.layer !== s.layer) add("whoosh", s.in);
      else if (p.text !== s.text) add(s.text ? "pop" : "slap", s.in);
    });
  }
}
snd.sort((a, b) => a[1] - b[1]);
const sfx = [];
for (const s of snd) if (!sfx.length || s[1] - sfx[sfx.length - 1][1] >= 0.12) sfx.push(s);

// The camera stands still unless the storyboard asks for it. With "cam": "auto", `check` measures where
// everything sits and writes cam.json: one move per moment, towards whatever has just appeared.
// "cam": [{ "in": cue, "box": [left, top, right, bottom], "zoom": 1.4 }] sets the moves by hand.
const CAM = path.join(DIR, "cam.json");
const sig = crypto.createHash("sha1").update(JSON.stringify(sb)).update(JSON.stringify(tm.lines)).digest("hex").slice(0, 12);
// Same numbers as the frame in src/kit/Kit.tsx: the picture lives between the source line and the caption.
const FRAME = { w: 1920, h: 1080, top: 120, bottom: 940, zmax: 1.42 };
const MIDY = (FRAME.top + FRAME.bottom) / 2;
const clampN = (v, a, b) => Math.max(a, Math.min(b, v));
// the camera position that frames a box with some air around it
const aim = ([x0, y0, x1, y1], zmax = FRAME.zmax) => {
  const z = clampN(Math.min(FRAME.w / (x1 - x0 + 300), (FRAME.bottom - FRAME.top) / (y1 - y0 + 180)), 1, zmax);
  return { cx: r2(clampN((x0 + x1) / 2, FRAME.w / 2 / z, FRAME.w - FRAME.w / 2 / z)), cy: r2(clampN((y0 + y1) / 2, MIDY / z, FRAME.h - (FRAME.h - MIDY) / z)), z: Math.round(z * 1000) / 1000 };
};
// what that camera position shows of the page
const viewOf = ({ cx, cy, z }) => [cx - FRAME.w / 2 / z, cy - (MIDY - FRAME.top) / z, cx + FRAME.w / 2 / z, cy + (FRAME.bottom - MIDY) / z];
let cam = [];
if (Array.isArray(sb0.cam)) {
  // moves set by hand: the box is in the picture's own units (its viewBox), framed exactly, with no
  // margin added and no limit at the edge of the page. A picture larger than the frame is a map the
  // camera travels over; a box as large as the whole map pulls the camera back.
  const pic = (sb0.els ?? []).find((e) => e.t === "svg" && e.markup);
  const vbw = pic ? Number((/viewBox=["']\s*[\d.-]+[\s,]+[\d.-]+[\s,]+([\d.]+)/.exec(pic.markup) ?? [])[1]) || FRAME.w : FRAME.w;
  const ks = FRAME.w / vbw;
  cam = walk(sb0.cam, "cam", true).map((k) => {
    const [x0, y0, x1, y1] = k.box.map((v) => v * ks);
    const z = Math.min(FRAME.w / (x1 - x0), (FRAME.bottom - FRAME.top) / (y1 - y0), k.zoom ?? 4);
    return { in: k.in, cx: r2((x0 + x1) / 2), cy: r2((y0 + y1) / 2), z: Math.round(z * 1000) / 1000 };
  });
}
else if (sb0.cam === "auto" && fs.existsSync(CAM)) {
  const saved = JSON.parse(fs.readFileSync(CAM, "utf8"));
  if (saved.sig === sig) cam = saved.keys;
}
if (errors.length) {
  console.log(`✗ ${errors.length} cue problem(s):\n  ${errors.join("\n  ")}`);
  process.exit(1);
}
const autoCam = sb0.cam === "auto";

const props = { sb, caps: tm.caps, duration: tm.duration, audio: "voice.wav", sfx, theme: sb0.theme ?? "night", captions: sb0.captions ?? true, cam };
const shared = path.join(DIR, "_shared/sfx");
// sound effects are generated, not downloaded: scripts/sfx.mjs → assets/sfx, copied next to the voice
if (!fs.existsSync(shared)) {
  if (!fs.existsSync(path.join(ROOT, "assets/sfx/pop.wav"))) spawnSync(process.execPath, [path.join(ROOT, "scripts/sfx.mjs")], { stdio: "ignore" });
  fs.cpSync(path.join(ROOT, "assets/sfx"), shared, { recursive: true });
}
const env = { ...process.env };
const REM = path.join(ROOT, "node_modules/.bin/remotion");
const run = (args) => spawnSync(REM, args, { cwd: ROOT, env, encoding: "utf8", maxBuffer: 256 * 1024 * 1024 });
fs.mkdirSync(path.join(HOME, "out"), { recursive: true });
const t0 = Date.now();

if (cmd !== "check" && autoCam && !cam.length) console.log("! no camera track for this storyboard yet: run check first, it writes cam.json");
if (cmd === "render") {
  fs.writeFileSync(path.join(DIR, "props.json"), JSON.stringify(props));
  const out = path.join(HOME, "out", `${slug}.mp4`);
  const r = run(["render", "src/index.ts", "PaperTalk", out, `--props=${path.join(DIR, "props.json")}`, `--public-dir=${DIR}`, "--log=error"]);
  if (r.status) {
    console.log((r.stdout + r.stderr).slice(-2000));
    process.exit(1);
  }
  console.log(`${out} · ${Math.round((Date.now() - t0) / 1000)} s`);
} else if (cmd === "still") {
  fs.writeFileSync(path.join(DIR, "props.json"), JSON.stringify(props));
  const out = path.join(HOME, "out", `${slug}-${arg}.png`);
  const r = run(["still", "src/index.ts", "PaperTalk", out, `--props=${path.join(DIR, "props.json")}`, `--public-dir=${DIR}`, `--frame=${Math.round(+arg * 30)}`, "--scale=0.5", "--log=error"]);
  console.log(r.status ? (r.stdout + r.stderr).slice(-1500) : out);
} else {
  // check: the moments right after each thing appears
  const ts = [];
  const push = (v) => v != null && ts.push(v + 0.65);
  // every time anything starts, wherever it sits in the element
  const collect = (o) => {
    if (Array.isArray(o)) return o.forEach(collect);
    if (!o || typeof o !== "object") return;
    for (const [k, v] of Object.entries(o)) {
      if (k === "in" && typeof v === "number") push(v);
      else if (k === "ins" && Array.isArray(v)) v.forEach((x) => typeof x === "number" && push(x));
      else collect(v);
    }
  };
  sb.els.forEach(collect);
  const times = [];
  for (const v of ts.filter((v) => v < tm.duration - 0.05).sort((a, b) => a - b)) {
    if (times.length && v - times[times.length - 1] < 0.45) times[times.length - 1] = r2(v);
    else times.push(r2(v));
  }
  fs.writeFileSync(path.join(DIR, "props-check.json"), JSON.stringify({ ...props, cam: [], check: times }));
  const dir = path.join(HOME, "out", `${slug}-check`);
  fs.rmSync(dir, { recursive: true, force: true });
  const r = run(["render", "src/index.ts", "PaperTalk", dir, "--sequence", "--image-format=jpeg", "--scale=0.25", `--props=${path.join(DIR, "props-check.json")}`, `--public-dir=${DIR}`, "--log=verbose"]);
  const logs = (r.stdout + r.stderr).split("\n").filter((l) => l.includes("PRIMERCHECK "));
  if (r.status) {
    console.log((r.stdout + r.stderr).split("\n").filter((l) => /error/i.test(l)).slice(-15).join("\n"));
    process.exit(1);
  }
  const issues = new Map();
  for (const l of logs) {
    try {
      const j = JSON.parse(l.slice(l.indexOf("PRIMERCHECK ") + 12).trim());
      for (const s of j.issues) issues.set(s, [...(issues.get(s) ?? []), j.t]);
    } catch {
      /* a log line split by the logger */
    }
  }
  // the camera track: at each moment, frame what has appeared in the last few seconds
  if (autoCam) {
    const seen = new Map();
    for (const l of (r.stdout + r.stderr).split("\n").filter((l) => l.includes("PRIMERCAM "))) {
      try {
        const j = JSON.parse(l.slice(l.indexOf("PRIMERCAM ") + 10).trim());
        seen.set(j.t, [...(seen.get(j.t) ?? []), ...j.b]);
      } catch {
        /* a log line split by the logger */
      }
    }
    const moments = [...seen].sort((a, b) => a[0] - b[0]);
    const idOf = (b) => b.map((v) => Math.round(v / 8)).join(",");
    const WINDOW = 6; // seconds a new thing stays "what we are looking at"
    const fresh = [];
    const keys = [];
    let before = new Set();
    for (const [t, boxes] of moments) {
      const usable = boxes.filter(([x0, y0, x1, y1]) => (x1 - x0) * (y1 - y0) < 0.6 * 1920 * 1080 && x1 > 0 && y1 > 0 && x0 < 1920 && y0 < 1080);
      for (const b of usable) if (!before.has(idOf(b))) fresh.push([t, b]);
      before = new Set(usable.map(idOf));
      const live = fresh.filter(([at]) => at > t - WINDOW).map(([, b]) => b);
      if (!live.length) continue;
      let box = [Math.min(...live.map((b) => b[0])), Math.min(...live.map((b) => b[1])), Math.max(...live.map((b) => b[2])), Math.max(...live.map((b) => b[3]))];
      // Text is never sliced by the frame: if the view would cut a piece of text, it widens to take
      // that text in whole. Lines and shapes may leave the frame. So a crowded picture is shown whole,
      // and the camera comes close only where there is room for it.
      const texts = usable.filter((b) => b[4]);
      const floor = 1;
      for (let pass = 0; pass < 8; pass++) {
        const v = viewOf(aim(box));
        const seenPart = ([x0, y0, x1, y1]) => {
          const ix = Math.min(x1, v[2]) - Math.max(x0, v[0]);
          const iy = Math.min(y1, v[3]) - Math.max(y0, v[1]);
          return ix > 0 && iy > 0 ? (ix * iy) / ((x1 - x0) * (y1 - y0)) : 0;
        };
        const cutBy = texts.map((b) => [seenPart(b), b]).filter(([part]) => part > 0.04 && part < 0.995).sort((p, q) => q[0] - p[0]);
        let grew = false;
        for (const [, b] of cutBy) {
          const wider = [Math.min(box[0], b[0] - 24), Math.min(box[1], b[1] - 24), Math.max(box[2], b[2] + 24), Math.max(box[3], b[3] + 24)];
          if (b[4] === 2 || aim(wider).z >= floor) {
            box = wider;
            grew = true;
          }
        }
        if (!grew) break;
      }
      const k = { in: r2(Math.max(0, t - 0.65)), ...aim(box) };
      const last = keys[keys.length - 1];
      const near = last && Math.hypot(k.cx - last.cx, k.cy - last.cy) < 90 / k.z && Math.abs(k.z / last.z - 1) < 0.06;
      if (!near) keys.push(k);
    }
    fs.writeFileSync(CAM, JSON.stringify({ sig, keys }));
    console.log(`camera: ${keys.length} moves from ${moments.length} moments → cam.json`);
  }
  // contact sheets, 16 frames to a sheet, drawn by Remotion itself (no other tools needed)
  const frames = fs.readdirSync(dir).filter((f) => /^element-\d+\.jpe?g$/.test(f)).sort();
  for (const f of fs.readdirSync(path.join(HOME, "out")).filter((f) => f.startsWith(`${slug}-check-`) && f.endsWith(".png"))) fs.rmSync(path.join(HOME, "out", f));
  const sheets = [];
  for (let s = 0; s * 16 < frames.length; s++) {
    const pf = path.join(dir, `sheet-${s + 1}.json`);
    fs.writeFileSync(pf, JSON.stringify({ frames: frames.slice(s * 16, s * 16 + 16) }));
    const png = path.join(HOME, "out", `${slug}-check-${s + 1}.png`);
    const r2 = run(["still", "src/index.ts", "Sheet", png, `--props=${pf}`, `--public-dir=${dir}`, "--log=error"]);
    if (r2.status) console.log(`! sheet ${s + 1}: ${(r2.stdout + r2.stderr).trim().slice(-300)}`);
    else sheets.push(png);
  }
  console.log(`check: ${times.length} moments · ${logs.length} probed · ${Math.round((Date.now() - t0) / 1000)} s`);
  if (!logs.length) console.log("! no probe output: the logger did not pass browser logs");
  console.log(issues.size ? `${issues.size} issue(s):\n  ${[...issues].map(([s, at]) => `${s}  @ ${at.slice(0, 4).join(", ")}${at.length > 4 ? " …" : ""}`).join("\n  ")}` : "no overlaps, nothing cut off");
  console.log(`sheets: ${sheets.join(", ")}`);
}
