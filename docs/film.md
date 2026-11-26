# Films made in code

The storyboard route (`storyboard.json`, `docs/storyboard.md`) puts ready-made elements on one picture. This route is for
videos where the picture itself has to be built: a light cone that opens, a sheet of spacetime that heaves, a
ray-traced black hole. Each scene is a small paint function that draws one frame on a canvas, in 2D or 3D, and the
voice sets the clock.

Worked example: [`examples/null-cone-gravity`](../examples/null-cone-gravity), a 2:51 explainer of a physics paper,
13 scenes.

Use 3D only when it serves the explanation: a shape that is 3D in the source (a cone, a surface, a lensed sky), or a
turn that shows something a flat view hides. A plot stays a flat plot.

## The look

- Pure black page, warm white `#F2EDE4` (`WHITE`), one gold `#D4A84B` (`GOLD`) for the thing in focus. No blue, no glow,
  no gradients for decoration. Grain is laid over every frame so dark gradients do not band.
- One big moving object per scene, filling most of the frame. It moves for a reason: it grows, turns, bends, gets cut.
- On-screen words are names and numbers only (`corner`, `0.90`, `106/45`, the author on the end card). The voice
  carries the sentences.
- Lines survive X's 2 Mbit/s re-encode: 3D strokes are drawn 1.15 × the width asked and never under 1.5 px (white)
  or 2.2 px (gold). `path2` and text draw exactly what you ask, so keep their lines at 1.4 px or more.
- Every number on screen is computed in the scene code from the source's own formulas, with the equation or page in
  a comment (see the head of each scene in the example).

## A film folder

```
videos/<name>/                  (or examples/<name>/)
  facts.md                      quotes from the source, verbatim, each with its page, section or equation
  script.txt                    the approved script: per scene, what is on screen and what the voice says
  film.json                     scene order and timing
  voice/<id>.wav                one voice clip per scene (generated, not committed)
  voice/<id>.words.json         word timestamps of that clip, from a transcription (optional)
  voice/cues.json               each clip's length and the times of its key words
  src/index.ts                  registerRoot(Root)
  src/Root.tsx                  export const { Root } = makeFilm({ scenes: SCENES, timing: T })
  src/timing.ts                 export const T = makeTiming(film, cues); export const cuesOf = T.cuesOf
  src/scenes/index.ts           { s01, s02, … }
  src/scenes/s01.ts …           one paint function per scene
```

`script.txt` lists the scenes in order, each with a `Voice:` line (the example's layout), or as papertalk's narration
script with one `# Title` block per scene. `film.json`:

```json
{ "fps": 30, "breath": 0.6, "scenes": ["s01", "s02", "s03"],
  "lead": { "s01": 0.5 }, "tail": { "s03": 2.4 },
  "crossfade": 12, "endFade": 15,
  "review": { "s02": ["no fixed stage"] }, "x2m": [["s02", 4]] }
```

A scene lasts `lead` + its clip + `breath` seconds (`tail` instead of the breath where it holds longer, such as the end
card). Cuts crossfade over 12 frames; the film fades to black over the last 15. `review` and `x2m` choose what the
review grabs (below). Scene ids are letters and digits.

## The engine: `src/kit/3d`

Scene code imports everything from `papertalk/kit/3d` (an alias set in `remotion.config.ts`, so a film folder can sit
anywhere).

| Module | What it gives |
|---|---|
| `math` | `V3` vectors, `sstep(a, b, x)`, `ease`, `easeOut`, `prog`, `window4`, `lerp`, rotations, `rng(seed)`, `hash1`, `noise1`, `gauss` |
| `cam` | `orbit(target, azDeg, elDeg, dist, fovDeg, { cx, cy, roll })` → a `Camera` with `project(p)` → `[x, y, depth]` |
| `draw` | `WHITE`, `GOLD`, `rgba`; `line3`, `poly3`, `dot3`, `circlePts` straight onto the canvas; `Layer3D` (add lines, faces, dots, then `flush()`: painted back to front); `path2`, `text`, `number` (digits in fixed slots); `grain` |
| `gl` | `drawFrag(gl, key, frag, uniforms)`: one full-screen WebGL2 fragment shader |
| `blackhole` | `blackHole(gl, { t, az, el, dist, fade, shift })`: a ray-traced Schwarzschild black hole with a gold disk, the example of a shader element |
| `timing` | `makeTiming(film, cues)`: `cuesOf(id)`, `sceneSec`, `STARTS`, `FILM_FRAMES` |
| `Stage` | `makeFilm({ scenes, timing })`: the stage and the compositions `S01` …, `Keys`, `Pick`, `Film` |

A scene:

```ts
import { GOLD, SceneDef, ease, line3, orbit, sstep } from 'papertalk/kit/3d';
import { cuesOf } from '../timing';

const cue = cuesOf('s04');

export const s04: SceneDef = {
  id: 's04',
  key: 10.7,                                   // the key still: the most telling moment, seconds into the scene
  paint: ({ c, t, D }) => {                    // t: seconds into the scene, D: its length
    const cam = orbit([0, 0, 0], 30 + 2 * t, 18, 6, 30);
    const grow = sstep(cue('gravitational waves') - 0.6, cue('gravitational waves') + 0.4, t);
    line3(c, cam, [[0, -1, 0], [0, -1 + 2 * ease(grow), 0]], GOLD, 1, 3);
  },
};
```

Rules the stage relies on:

- **A frame is a pure function of the frame number.** No `Date`, no `Math.random`, no state kept between calls:
  Remotion renders frames out of order and in parallel tabs. Random-looking things come from `rng(seed)`, `hash1` and
  `noise1`; tables are computed once at module load.
- **Beats are cue times.** Write `sstep(cue('the corner') - 0.3, cue('the corner') + 0.4, t)`, never a bare second.
  A new take then only needs a new `cues.json`. A missing cue stops the render with its name.
- **Depth.** For one convex object, draw the half facing away, then what is inside, then the half facing the camera
  (the example's `diamond`). For many objects or a mesh, use a `Layer3D`.
- **Shaders.** A scene with `usesGL: true` gets the WebGL canvas as `gl`; its 2D drawing is laid over the shader. Pass
  time as a uniform. Headless Chrome needs `--gl=angle` (the scripts pass it).
- **Carry the object across a cut.** Start a scene on the last camera of the one before, so the object stays in place
  while the crossfade runs (the example's scenes 4, 6, 10 and 13).

## The workflow

`pt film <name> <step>` in the plugin, or `node scripts/film.mjs <folder or name> <step>` in a clone. Work files go to
`out/<name>/`, the film to `out/<name>.mp4`.

1. **Facts.** Read the source and write `facts.md`: every claim with its verbatim quote and its page, section, figure
   or equation. Mark what is yours (a check you computed, a plain-language gloss) as yours.
2. **Script.** Write `script.txt`, scene by scene: the picture and the voice line, each line resting on facts.md.
   **The owner approves the whole script before anything is built.** Changes after the voice is made cost a new take.
3. **Voice: one clip per scene.** `pt film <name> lines` writes `voice/lines.json`, the text of each scene. Make one
   clip per scene, saved as `voice/<id>.wav` (16-bit PCM WAV, mono or stereo). See "Voices" below.
4. **Word timestamps → `cues.json`.** List the key words of each scene in `voice/cues.json` as
   `"s03": { "dur": 0, "cues": { "the corner": null, "ray by ray": null } }` (the words where the picture changes;
   `"word#2"` is the second time it is said). Then `pt film <name> cues` measures each clip and fills in the times:
   from `voice/<id>.words.json` when there is a transcription, else from the local aligner, which knows the text and
   lands within a few tenths of a second.
5. **Scenes.** Write `film.json` and the scenes. Time every change from the cues.
6. **Key stills.** `pt film <name> keys` renders each scene's key moment into one sheet; `pt film <name> pick NAME
   '[["s04",10.7],["s08",13.4]]'` renders any moments. Look at them, fix, repeat. **Show the owner the stills before
   the full render.**
7. **Full render.** `pt film <name> render` (the picture, muted), then `voice` (each clip at its scene start,
   loudness-normalised in two passes to −16 LUFS, true peak −1.5 dB) and `mux`. `pt film <name> make` runs the three
   and the review.
8. **Review the finished file itself.** `pt film <name> review` checks the mp4, not the code:
   - its length against the timing;
   - contact sheets at 2 frames a second (`sheet-N.jpg`);
   - a frame half a second after each cue word (`cues.jpg`, labels in `cues.txt`): does each show what its words say?
   - 10 s re-encoded at 2 Mbit/s, as X does, with a still from both and their SSIM: thin lines and gold must survive;
   - loudness: −16 LUFS integrated (±1) and true peak at most −1 dBTP.

   Look at the sheets and frames yourself before calling the film done.

**One render at a time**, with at most 2 Chrome tabs (`PAPERTALK_CONCURRENCY`, default 2): a 16 GB laptop runs out of
memory with more. The scripts hold a lock in `out/`, so a second render refuses to start.

## Voices

What has been used and works:

- **Speko MCP, Inworld "Dennis"** (the example). In Claude Code with the Speko MCP server: per scene, `audio.synthesize`
  with the scene's text from `voice/lines.json`, the Inworld provider and the voice id of "Dennis" from `voices.list`;
  save the returned audio (its base64, or its download link) as `voice/<id>.wav`. Then `audio.transcribe` with that
  download link (valid 15 minutes) and `word_timestamps: true`; save the result as `voice/<id>.words.json`. Its
  `{ "words": [{ "text", "start_ms", "end_ms" }] }` is read as is. Make a sample of two voices and let the owner choose
  before making every clip.
- **The free local voice (Kokoro)**: `pt film <name> tts af_heart` makes every missing clip on this machine, sentence by
  sentence, with no key; the cues then come from the local aligner.
- **Any other TTS**: save its clips as `voice/<id>.wav`. Transcribe them for exact cue times, or let the aligner do it.

Clips must be 16-bit PCM WAV; convert anything else first: `ffmpeg -i s01.mp3 -c:a pcm_s16le voice/s01.wav`.

ElevenLabs is wired into the storyboard route (`pt voice <name> --eleven`), not into this one yet: make its clips
elsewhere and drop them into `voice/`.

The storyboard route keeps its own voice step: `pt voice <name>` makes one track for the whole script, and
`pt voice <name> take.wav --times words.json` takes exact word times from a transcription of that take.

## Rebuilding the example

See [`examples/null-cone-gravity/README.md`](../examples/null-cone-gravity/README.md).
