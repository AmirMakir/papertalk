# Gravity from the null cone

A 2:51 explainer, 13 scenes, made in code with papertalk's film engine (`src/kit/3d`, `docs/film.md`).

It explains the preprint **"An algebraic quantization of gravity from the null cone"** by Venkatesa Chandrasekaran
(Stanford), [arXiv:2611.34924](https://arxiv.org/abs/2611.34924), November 2026. The ideas, figures referred to and
quotes in `facts.md` are the author's; the pictures and the narration are ours. The paper itself is not in this
repository: read it on arXiv.

`facts.md` here is a shortened public copy that shows the method. A real facts file can quote much more of the
source, verbatim and at length, because it stays local in `videos/<name>/` and is never published.

## What is here

| File | What it is |
|---|---|
| `facts.md` | every claim the video makes, in our words, with its page and equation, a few short quotes, the caveats and the checks behind each number on screen |
| `script.txt` | the approved script: per scene, the picture and the voice line |
| `film.json` | scene order, the lead before scene 1, the held end card, crossfades, what the review grabs |
| `voice/cues.json` | each voice clip's length and the time of each key word in it |
| `src/scenes/common.ts` | the causal diamond: two light cones meeting at the gold corner, drawn back half, inside, front half |
| `src/scenes/s01.ts` … `s13.ts` | one paint function per scene; the head of each says what it shows and where its numbers come from |

The numbers on screen are computed in the scenes: the clock readings 0.90 and 1.18 (eqs. 3.26c and 3.27, for the
pulse drawn), the gauge that never passes 1 (Cauchy–Schwarz, eq. 4.30), the two sums of scene 8 (eqs. 4.33 and 4.34,
s = 50, limit 4.219) and 106/45 (eq. 5.69). The black hole of scene 10 is the engine's `blackHole()` shader.

## Rebuilding it

From the root of a papertalk clone (`npm install` first; ffmpeg for the voice, mux and review steps).

1. **The voice.** The clips are not in the repository (8 MB, generated). They were made with the Speko MCP server:
   Inworld's "Dennis" voice, one clip per scene, `voice/s01.wav` … `voice/s13.wav` (24 kHz mono). The text of each
   clip is in `voice/lines.json` after

       node scripts/film.mjs examples/null-cone-gravity lines

   Any other voice works too, for example the free local one:

       node scripts/film.mjs examples/null-cone-gravity tts af_heart

   A new voice reads at its own pace, so measure the new clips and move the cues onto them (from
   `voice/<id>.words.json` when you have a word-timestamp transcription, else with the local aligner):

       node scripts/film.mjs examples/null-cone-gravity cues

   The scenes are timed from `cues.json` only, so nothing else changes.

2. **Look before rendering.** The key still of every scene, then any moments you choose:

       node scripts/film.mjs examples/null-cone-gravity keys
       node scripts/film.mjs examples/null-cone-gravity pick check '[["s04",10.7],["s10",14.2]]'

3. **The film.** The picture (about 5,100 frames), the voice track at −16 LUFS, the two together, and the review:

       node scripts/film.mjs examples/null-cone-gravity make

   This writes `out/null-cone-gravity.mp4`, with the work files and the review in `out/null-cone-gravity/`.
   Renders use `--gl=angle` and two Chrome tabs; run one at a time.

Without the voice clips, the picture alone still renders from `cues.json` as it is (`keys`, `pick`, `render`).
