#!/usr/bin/env node
// Films made in code: scenes painted by the engine in src/kit/3d, each scene timed by its own voice clip.
// The whole workflow is in docs/film.md; the worked example is examples/null-cone-gravity.
//
//   node scripts/film.mjs <film> <step> [args]
//
// <film> is a folder (examples/null-cone-gravity) or a name under videos/ (<home>/videos/<name>). It holds
// film.json, script.txt, src/index.ts (the scenes), voice/<id>.wav (one clip per scene) and voice/cues.json.
//
//   lines                  voice/lines.json: each scene's voice text from script.txt, to send to any TTS
//   tts [voice]            the free local voice (Kokoro, af_heart by default): voice/<id>.wav for each scene that has none
//   cues [id …]            each clip's length, and the time of every cue word: from voice/<id>.words.json (a word-timestamp
//                          transcription) or else the local aligner → voice/cues.json
//   starts                 where each scene starts in the film, as JSON
//   keys                   one key still per scene → out/<name>/keys.png
//   pick NAME PICKS [cols] any frames, PICKS = '[["s04",10.7],["s08",13.4]]' (scene, seconds) → out/<name>/NAME.png
//   render                 the picture, muted → out/<name>/picture.mp4
//   voice                  the voice track: each clip at its scene start, −16 LUFS, true peak −1.5 dB → out/<name>/voice.wav
//   mux                    picture + voice → out/<name>.mp4
//   review [file]          contact sheets at 2 fps, frames at cue words, a 2 Mbit/s re-encode test, loudness → out/<name>/review/
//   make                   render, voice, mux and review, one after the other
//
// Renders run one at a time (a lock file in out/), with at most 2 Chrome tabs (PAPERTALK_CONCURRENCY), --gl=angle.
// The voice, mux and review steps need ffmpeg; the labelled cue sheet uses ImageMagick when it is there.
import fs from "node:fs";
import path from "node:path";
import { spawnSync } from "node:child_process";
import { align, readWav } from "./align.mjs";
import { parseScript } from "./script.mjs";

const ROOT = path.resolve(path.dirname(new URL(import.meta.url).pathname), "..");
// videos/ and out/ live in the working folder: the repo itself, or ~/papertalk for the plugin
const HOME = process.env.PAPERTALK_HOME || ROOT;
const [where, step, ...args] = process.argv.slice(2);

const die = (m) => {
  console.error(`✗ ${m}`);
  process.exit(1);
};
if (!where || !step) die("usage: film.mjs <film folder or name> <lines|tts|cues|starts|keys|pick|render|voice|mux|review|make> [args]");
const DIR = [path.resolve(where), path.join(HOME, "videos", where)].find((d) => fs.existsSync(path.join(d, "film.json")));
if (!DIR) die(`no film.json in ${path.resolve(where)} or ${path.join(HOME, "videos", where)}`);
const NAME = path.basename(DIR);
const readJson = (f) => JSON.parse(fs.readFileSync(f, "utf8"));
const FILM = readJson(path.join(DIR, "film.json"));
const IDS = FILM.scenes ?? die("film.json has no \"scenes\" list");
const VOICE = path.join(DIR, "voice");
const CUES_FILE = path.join(VOICE, "cues.json");
const OUT = path.join(HOME, "out", NAME);
const FINAL = path.join(HOME, "out", `${NAME}.mp4`);
const r2 = (v) => Math.round(v * 100) / 100;
const norm = (s) => String(s).toLowerCase().replace(/[^a-z0-9]/g, "");

// ── tools ──
const has = (bin) => !spawnSync(bin, ["-version"], { stdio: "ignore" }).error;
function ffmpeg(a, quiet = true) {
  if (!has("ffmpeg")) die("this step needs ffmpeg (macOS: brew install ffmpeg; Linux: apt install ffmpeg)");
  const r = spawnSync("ffmpeg", ["-hide_banner", "-y", ...(quiet ? ["-loglevel", "error"] : []), ...a], { encoding: "utf8", maxBuffer: 64 * 1024 * 1024 });
  if (r.status) die(`ffmpeg failed: ${(r.stderr ?? "").trim().split("\n").slice(-4).join(" | ")}`);
  return r.stderr ?? "";
}

// One render at a time, on any film: a second one would fight the first for memory.
const LOCK = path.join(HOME, "out", ".film-render.lock");
const alive = (pid) => {
  try {
    process.kill(pid, 0);
    return true;
  } catch (e) {
    return e.code === "EPERM";
  }
};
function remotion(a) {
  fs.mkdirSync(path.dirname(LOCK), { recursive: true });
  const old = fs.existsSync(LOCK) ? Number(fs.readFileSync(LOCK, "utf8")) : 0;
  if (old && old !== process.pid && alive(old)) die(`another film render is running (pid ${old}): one render at a time`);
  fs.writeFileSync(LOCK, String(process.pid));
  const conc = process.env.PAPERTALK_CONCURRENCY || "2";
  const entry = path.join(DIR, "src", "index.ts");
  const rem = path.join(ROOT, "node_modules", ".bin", "remotion");
  // cwd is papertalk itself, so remotion.config.ts (and its "papertalk" import alias) applies
  const r = spawnSync(rem, ["render", entry, ...a, "--gl=angle", `--concurrency=${conc}`, "--log=error"], { cwd: ROOT, stdio: "inherit" });
  fs.rmSync(LOCK, { force: true });
  if (r.status || r.error) die(`render failed${r.error ? `: ${r.error.message}` : ""}`);
}

// A grid of the PNG frames Remotion wrote into a folder (element-0.png … or element-00.png …).
function sheet(dir, out, cols, w = 640) {
  const files = fs.readdirSync(dir).filter((f) => /^element-\d+\.png$/.test(f)).sort();
  if (!files.length) die(`no frames in ${dir}`);
  const num = files[0].match(/\d+/)[0];
  const rows = Math.ceil(files.length / cols);
  ffmpeg(["-start_number", String(Number(num)), "-i", path.join(dir, `element-%0${num.length}d.png`), "-vf", `scale=${w}:-1,tile=${cols}x${rows}:padding=4:margin=4:color=0x222222`, "-frames:v", "1", out]);
  return out;
}

// ── timing: the same sums as src/kit/3d/timing.ts, from the same two files ──
function starts() {
  const cues = readJson(CUES_FILE);
  const fps = FILM.fps ?? 30;
  let acc = 0;
  const scenes = IDS.map((id) => {
    if (typeof cues[id]?.dur !== "number") die(`voice/cues.json has no clip length for ${id}: run the cues step`);
    const lead = FILM.lead?.[id] ?? 0;
    const frames = Math.round((lead + cues[id].dur + (FILM.tail?.[id] ?? FILM.breath ?? 0.6)) * fps);
    const s = { id, start: acc, frames, lead, dur: cues[id].dur };
    acc += frames;
    return s;
  });
  return { fps, total: acc, scenes };
}

// ── the voice text of each scene, from script.txt ──
// Two layouts work. Numbered scenes with a Voice line (the example):
//   1. HOOK
//      Picture: …
//      Voice: "This is a diamond of spacetime. …"
// or papertalk's narration script, one "# Title" block per scene with its lines below.
function sceneLines() {
  const file = path.join(DIR, "script.txt");
  if (!fs.existsSync(file)) die("no script.txt");
  const text = fs.readFileSync(file, "utf8");
  let texts;
  if (/^\s*Voice:/m.test(text)) texts = [...text.matchAll(/^\s*Voice:\s*(.+?)\s*$/gm)].map((m) => m[1].replace(/^["“]|["”]$/g, "").trim());
  else {
    const sc = parseScript(text);
    texts = sc.blocks.map((b) => sc.lines.filter((l) => l.block === b.id).map((l) => l.spoken).join(" "));
  }
  if (texts.length !== IDS.length) die(`script.txt has ${texts.length} scenes, film.json lists ${IDS.length}`);
  return Object.fromEntries(IDS.map((id, i) => [id, texts[i]]));
}

// ── word times of one clip: a transcription if there is one, else the local aligner ──
// A transcription is voice/<id>.words.json: { "words": [{ "text", "start_ms", "end_ms" }] } (Speko's audio.transcribe
// with word_timestamps), or [{ "word"|"text", "start", "end" }] in seconds.
function heard(id, x, sr, line) {
  const f = path.join(VOICE, `${id}.words.json`);
  if (fs.existsSync(f)) {
    const j = readJson(f);
    const ws = j.words ?? j.result?.words ?? j.transcript?.words ?? j;
    if (!Array.isArray(ws)) die(`${f}: no words list`);
    return { from: "transcription", words: ws.map((w) => ({ text: w.text ?? w.word, start: w.start_ms != null ? w.start_ms / 1000 : w.start })) };
  }
  if (!line) die(`${id}: no voice/${id}.words.json and no text for it in script.txt`);
  const sc = parseScript(line);
  const a = align(x, sr, sc.words).words;
  return { from: "aligner", words: sc.words.map((w, i) => ({ text: w.tok, start: a[i].start })) };
}
// first (or #n-th) place where the cue's words are said; tokens are compared joined, so "GPT-6" matches "GPT 6"
function find(words, name) {
  const [phrase, occ] = name.split("#");
  const want = norm(phrase);
  let seen = 0;
  for (let i = 0; i < words.length; i++) {
    let got = "";
    for (let k = i; k < words.length && got.length < want.length; k++) got += norm(words[k].text);
    if (got === want && ++seen === (Number(occ) || 1)) return words[i].start;
  }
  return null;
}
function writeCues(c) {
  const clip = (v) => (typeof v === "object" && v && "dur" in v ? `{"dur": ${v.dur}, "cues": {${Object.entries(v.cues ?? {}).map(([k, t]) => `${JSON.stringify(k)}: ${t}`).join(", ")}}}` : JSON.stringify(v));
  fs.writeFileSync(CUES_FILE, `{\n${Object.entries(c).map(([k, v]) => `  ${JSON.stringify(k)}: ${clip(v)}`).join(",\n")}\n}\n`);
}

// ── steps ──
const STEPS = {
  starts: () => console.log(JSON.stringify(starts(), null, 1)),

  lines: () => {
    const L = sceneLines();
    fs.mkdirSync(VOICE, { recursive: true });
    fs.writeFileSync(path.join(VOICE, "lines.json"), JSON.stringify(L, null, 2) + "\n");
    for (const [id, t] of Object.entries(L)) console.log(`${id}  ${t.length} chars  ${t.slice(0, 70)}${t.length > 70 ? "…" : ""}`);
    console.log(`→ ${path.join(VOICE, "lines.json")}: one clip per scene, saved as voice/<id>.wav`);
  },

  tts: () => {
    const voice = args[0] || process.env.PAPERTALK_LOCAL_VOICE || "af_heart";
    const L = sceneLines();
    const todo = Object.fromEntries(Object.entries(L).filter(([id]) => !fs.existsSync(path.join(VOICE, `${id}.wav`))));
    if (!Object.keys(todo).length) return console.log("every scene has its clip; delete a voice/<id>.wav to make it again");
    const tmp = path.join(VOICE, ".tts-lines.json");
    fs.mkdirSync(VOICE, { recursive: true });
    fs.writeFileSync(tmp, JSON.stringify(todo));
    console.log(`local voice ${voice}: ${Object.keys(todo).length} clip(s) (the first run downloads the model, ~90 MB)…`);
    spawnSync(process.execPath, [path.join(ROOT, "scripts", "tts-local.mjs"), VOICE, voice, tmp], { stdio: ["ignore", "ignore", "inherit"] });
    fs.rmSync(tmp, { force: true });
    const missing = Object.keys(todo).filter((id) => !fs.existsSync(path.join(VOICE, `${id}.wav`)));
    if (missing.length) die(`no clip for ${missing.join(", ")}`);
    console.log(`voice/${Object.keys(todo).join(".wav, voice/")}.wav · next: list the cue words in voice/cues.json, then the cues step`);
  },

  cues: () => {
    const cues = fs.existsSync(CUES_FILE) ? readJson(CUES_FILE) : {};
    let lines = null;
    try {
      lines = sceneLines();
    } catch {
      /* only needed by the aligner */
    }
    for (const id of args.length ? args : IDS) {
      const wav = path.join(VOICE, `${id}.wav`);
      if (!fs.existsSync(wav)) {
        console.log(`· ${id}: no voice/${id}.wav yet`);
        continue;
      }
      const { sr, x } = readWav(fs.readFileSync(wav));
      const c = (cues[id] ??= { dur: 0, cues: {} });
      c.dur = r2(x.length / sr);
      c.cues ??= {};
      const names = Object.keys(c.cues);
      if (!names.length) {
        console.log(`· ${id}: ${c.dur} s; no cue words listed yet (add them to voice/cues.json as "word": null)`);
        continue;
      }
      const h = heard(id, x, sr, lines?.[id]);
      const lost = [];
      for (const n of names) {
        const t = find(h.words, n);
        if (t == null) lost.push(n);
        else c.cues[n] = r2(t);
      }
      console.log(`${lost.length ? "!" : "✓"} ${id}: ${c.dur} s, ${names.length - lost.length}/${names.length} cues from the ${h.from}${lost.length ? `; not heard: ${lost.map((n) => `"${n}"`).join(", ")} (kept as they were)` : ""}`);
    }
    // film order first, anything else after
    const sorted = Object.fromEntries([...Object.keys(cues).filter((k) => !IDS.includes(k)), ...IDS.filter((k) => k in cues)].map((k) => [k, cues[k]]));
    writeCues(sorted);
    console.log(`→ ${CUES_FILE}`);
  },

  keys: () => {
    const dir = path.join(OUT, "keys");
    fs.rmSync(dir, { recursive: true, force: true });
    remotion(["Keys", dir, "--sequence", "--image-format=png"]);
    console.log(`keys: ${sheet(dir, path.join(OUT, "keys.png"), 4)} (frames in ${dir})`);
  },

  pick: () => {
    const [name, picks, cols = "3"] = args;
    if (!name || !picks) die(`usage: film.mjs ${where} pick NAME '[["s04",10.7],["s08",13.4]]' [cols]`);
    let list;
    try {
      list = JSON.parse(picks);
    } catch {
      die("PICKS must be JSON: [[\"s04\", 10.7], …]");
    }
    for (const p of list) if (!IDS.includes(p[0])) die(`no scene "${p[0]}" in film.json`);
    const dir = path.join(OUT, name);
    fs.rmSync(dir, { recursive: true, force: true });
    remotion(["Pick", dir, "--sequence", "--image-format=png", `--props=${JSON.stringify({ picks: list })}`]);
    console.log(`pick: ${sheet(dir, path.join(OUT, `${name}.png`), Number(cols))} (frames in ${dir})`);
  },

  render: () => {
    fs.mkdirSync(OUT, { recursive: true });
    const out = path.join(OUT, "picture.mp4");
    const t0 = Date.now();
    remotion(["Film", out, "--muted"]);
    console.log(`picture: ${out} · ${Math.round((Date.now() - t0) / 1000)} s`);
  },

  voice: () => {
    const st = starts();
    const total = st.total / st.fps;
    const ins = [];
    const parts = [];
    st.scenes.forEach((s, k) => {
      const wav = path.join(VOICE, `${s.id}.wav`);
      if (!fs.existsSync(wav)) die(`no voice/${s.id}.wav`);
      ins.push("-i", wav);
      const ms = Math.round((s.start / st.fps + s.lead) * 1000);
      parts.push(`[${k}:a]aresample=48000,aformat=channel_layouts=mono,pan=stereo|c0=c0|c1=c0,adelay=${ms}|${ms}[a${k}]`);
    });
    const n = st.scenes.length;
    const mix = `${st.scenes.map((_, k) => `[a${k}]`).join("")}amix=inputs=${n}:normalize=0:dropout_transition=0,apad,atrim=0:${total.toFixed(3)}[m]`;
    fs.mkdirSync(OUT, { recursive: true });
    const raw = path.join(OUT, "voice-raw.wav");
    ffmpeg([...ins, "-filter_complex", `${parts.join(";")};${mix}`, "-map", "[m]", "-c:a", "pcm_s24le", raw]);
    // two-pass loudness: measure, then normalise linearly to −16 LUFS with the true peak under −1.5 dB
    const target = "I=-16:TP=-1.5:LRA=11";
    const e = ffmpeg(["-i", raw, "-af", `loudnorm=${target}:print_format=json`, "-f", "null", "-"], false);
    const j = JSON.parse(e.slice(e.lastIndexOf("{"), e.lastIndexOf("}") + 1));
    const out = path.join(OUT, "voice.wav");
    ffmpeg(["-i", raw, "-af", `loudnorm=${target}:measured_I=${j.input_i}:measured_TP=${j.input_tp}:measured_LRA=${j.input_lra}:measured_thresh=${j.input_thresh}:offset=${j.target_offset}:linear=true,aresample=48000`, "-ar", "48000", "-c:a", "pcm_s24le", out]);
    console.log(`voice track: ${out} · ${total.toFixed(2)} s`);
  },

  mux: () => {
    const pic = path.join(OUT, "picture.mp4");
    const voc = path.join(OUT, "voice.wav");
    for (const f of [pic, voc]) if (!fs.existsSync(f)) die(`no ${f}: run the ${f === pic ? "render" : "voice"} step first`);
    // no -shortest: the voice track is already cut to the film's length, and -shortest can drop the last frames
    ffmpeg(["-i", pic, "-i", voc, "-c:v", "copy", "-c:a", "aac", "-b:a", "256k", "-movflags", "+faststart", FINAL]);
    console.log(`film: ${FINAL}`);
  },

  review: () => {
    const film = args[0] ? path.resolve(args[0]) : FINAL;
    if (!fs.existsSync(film)) die(`no ${film}`);
    const st = starts();
    const cues = readJson(CUES_FILE);
    const rv = path.join(OUT, "review");
    fs.rmSync(rv, { recursive: true, force: true });
    fs.mkdirSync(rv, { recursive: true });
    const report = [];
    // 0. the file is as long as the film the timing describes
    const p = spawnSync("ffprobe", ["-v", "error", "-select_streams", "v:0", "-count_packets", "-show_entries", "stream=nb_read_packets", "-of", "csv=p=0", film], { encoding: "utf8" });
    const frames = Number((p.stdout ?? "").trim());
    report.push(Math.abs(frames - st.total) <= 1 ? `✓ length: ${frames} frames, as the timing says` : `✗ length: ${frames} frames, the timing says ${st.total}: render again after changing cues.json or film.json`);
    // 1. contact sheets, 2 frames a second, 100 to a sheet
    ffmpeg(["-i", film, "-vf", "fps=2,scale=384:-1,tile=10x10:padding=4:color=0x222222", path.join(rv, "sheet-%d.jpg")]);
    const sheets = fs.readdirSync(rv).filter((f) => f.startsWith("sheet-")).length;
    report.push(`· contact sheets: ${sheets} (sheet-N.jpg, 2 frames a second)`);
    // 2. a frame half a second after each cue word starts
    const shots = [];
    for (const s of st.scenes) {
      const names = FILM.review?.[s.id] ?? Object.keys(cues[s.id]?.cues ?? {});
      for (const n of names) {
        const v = cues[s.id]?.cues?.[n];
        if (v == null) {
          report.push(`! review: no cue "${n}" in ${s.id}`);
          continue;
        }
        const t = s.start / st.fps + s.lead + v + 0.5;
        const f = path.join(rv, `cue-${String(shots.length).padStart(2, "0")}.jpg`);
        ffmpeg(["-ss", t.toFixed(3), "-i", film, "-frames:v", "1", "-vf", "scale=480:-1", f]);
        shots.push([f, `${s.id} ${n} @${t.toFixed(1)}s`]);
      }
    }
    fs.writeFileSync(path.join(rv, "cues.txt"), shots.map(([f, l]) => `${path.basename(f)}  ${l}`).join("\n") + "\n");
    if (shots.length) {
      const out = path.join(rv, "cues.jpg");
      // labelled with ImageMagick when it is there (it needs a font file it can read); else a plain grid
      const font = ["/System/Library/Fonts/Helvetica.ttc", "/System/Library/Fonts/Supplemental/Arial.ttf", "/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf", "C:\\Windows\\Fonts\\arial.ttf"].find((f) => fs.existsSync(f));
      if (has("magick") && font) {
        const a = ["montage"];
        for (const [f, l] of shots) a.push("-label", l, f);
        a.push("-font", font, "-pointsize", "14", "-fill", "white", "-background", "#222222", "-tile", "6x", "-geometry", "+4+4", out);
        const r = spawnSync("magick", a, { encoding: "utf8" });
        if (r.status) report.push(`! cue sheet: ${(r.stderr ?? "").trim().slice(0, 200)}`);
      } else {
        ffmpeg(["-i", path.join(rv, "cue-%02d.jpg"), "-vf", `tile=6x${Math.ceil(shots.length / 6)}:padding=4:margin=4:color=0x222222`, "-frames:v", "1", out]);
      }
      report.push(`· cue frames: ${shots.length} (cues.jpg, the labels are in cues.txt)`);
    }
    // 3. what X does to it: 10 s re-encoded at 2 Mbit/s, a still from both, and how alike they are
    const n = st.scenes.length;
    const wins = FILM.x2m ?? [[IDS[Math.floor(n / 3)], 2], [IDS[Math.floor((2 * n) / 3)], 2]];
    for (const [id, sec] of wins) {
      const s = st.scenes.find((x) => x.id === id);
      if (!s) {
        report.push(`! x2m: no scene ${id}`);
        continue;
      }
      const t0 = (s.start / st.fps + sec).toFixed(2);
      const lo = path.join(rv, `x2M-${id}.mp4`);
      ffmpeg(["-ss", t0, "-t", "10", "-i", film, "-c:v", "libx264", "-b:v", "2M", "-maxrate", "2M", "-bufsize", "4M", "-an", lo]);
      ffmpeg(["-ss", "5", "-i", lo, "-frames:v", "1", path.join(rv, `x2M-${id}.png`)]);
      ffmpeg(["-ss", (Number(t0) + 5).toFixed(2), "-i", film, "-frames:v", "1", path.join(rv, `hq-${id}.png`)]);
      const e = ffmpeg(["-i", lo, "-ss", t0, "-t", "10", "-i", film, "-lavfi", "[0:v][1:v]ssim", "-f", "null", "-"], false);
      const ssim = /All:([\d.]+)/.exec(e)?.[1];
      report.push(`· 2 Mbit/s, ${id} from ${sec} s: SSIM ${ssim ? Number(ssim).toFixed(3) : "?"} (compare x2M-${id}.png with hq-${id}.png: thin lines and gold must survive)`);
    }
    // 4. loudness of the finished file: −16 LUFS integrated, true peak at most −1 dBTP
    const e = ffmpeg(["-i", film, "-af", "ebur128=peak=true", "-f", "null", "-"], false);
    const sum = e.slice(e.lastIndexOf("Summary:"));
    const I = Number(/I:\s+(-?[\d.]+) LUFS/.exec(sum)?.[1]);
    const TP = Number(/True peak:\s+Peak:\s+(-?[\d.]+) dBFS/.exec(sum)?.[1]);
    if (Number.isNaN(I)) report.push("✗ loudness: no audio in the file (run voice and mux)");
    else report.push(`${Math.abs(I + 16) <= 1 && TP <= -1 ? "✓" : "✗"} loudness: ${I} LUFS (want −16 ± 1), true peak ${TP} dBTP (want ≤ −1)`);
    console.log(`review of ${film} → ${rv}\n  ${report.join("\n  ")}`);
    console.log("Now look at the sheets and the cue frames yourself: does each frame show what its words say?");
  },

  make: () => ["render", "voice", "mux", "review"].forEach((s) => STEPS[s]()),
};

if (!STEPS[step]) die(`unknown step "${step}". Steps: ${Object.keys(STEPS).join(", ")}`);
STEPS[step]();
