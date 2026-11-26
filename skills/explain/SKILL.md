---
name: explain
description: Turn a paper, blog post, essay or X post into a 1–4 minute horizontal explainer video where the picture shows exactly what the voice says, drawn in code (2D, or 3D where it helps) or from a storyboard. Use on /papertalk:explain <link or file>, "make a video of this paper/post", "explain this article in a video".
---

# papertalk: source in, explainer video out

The viewer should finish the video able to say the source's main idea in one sentence and know where to look in it. The video is not a teaser and not a full walk-through.

## Commands

Every step runs through one launcher. Below, `pt` stands for:

```
node "${CLAUDE_PLUGIN_ROOT}/scripts/papertalk.mjs"
```

Write it out in full in each Bash call. The first call of a session is `init`, with the settings the person chose when installing:

```
node "${CLAUDE_PLUGIN_ROOT}/scripts/papertalk.mjs" --data "${CLAUDE_PLUGIN_DATA}" --home "${user_config.output_dir}" --voice "${user_config.voice}" --local-voice "${user_config.local_voice}" init
```

`init` remembers these settings, installs the engine the first time (about 1 GB, 1–3 minutes: say so before running it, and run it in the background if your Bash tool allows), and checks the setup. Later calls need only `pt <command>`. Every path the commands print is absolute; the person's videos are in the folder `pt where` reports as `home`.

## Two routes

- **A film in code: the default.** Scenes painted on a canvas by papertalk's engine (`src/kit/3d`), one voice clip per scene, every beat timed at the word that names it. Read `${CLAUDE_PLUGIN_ROOT}/docs/film.md` before the first scene, and use `${CLAUDE_PLUGIN_ROOT}/examples/null-cone-gravity` as the model: its `film.json`, `voice/cues.json`, `src/scenes/common.ts` (the one big object) and a scene or two. Steps: `pt film <name> <step>`. Needs ffmpeg (`init` says whether it is there).
- **A storyboard: the quick route.** Ready-made elements on one picture, from `storyboard.json` (`${CLAUDE_PLUGIN_ROOT}/docs/storyboard.md`). Take it when the source is one picture (a system diagram, an example sentence, a post), when ffmpeg is missing, or when the person wants a video in about 15 minutes.

**3D only when it serves the explanation**: the thing is 3D in the source (a cone, a surface, a bent sky), or turning it shows what a flat view hides. A plot stays a flat plot; a list of steps stays flat.

## One command, two stops

When the person runs `/papertalk:explain <link or file>`:

1. Run `init`. If something is marked ✗, say what to do and stop.
   **The voice.** If `init` says "Voice: not chosen yet", ask the person once, before anything else:
   - **Free voice on this computer**: no key, no cost; about 90 MB downloads once. Male `am_michael` or female `af_heart`. To hear them first: `pt sample am_michael,af_heart`, then open the two WAVs it prints.
   - **ElevenLabs**: more natural, needs their API key. The safe place for it is the plugin's settings: `/plugin configure papertalk@papertalk`, which keeps the key in the system keychain; then `/reload-plugins`. Never ask for the key in chat and never write it anywhere yourself.
   - **Their own voice files** from another text-to-speech service. If a Speko MCP server is connected, offer its voices too (`docs/film.md`, "Voices").

   Save the answer with `pt setup --voice local am_michael` (or `--voice eleven`, `--voice files`), so later runs don't ask.
2. Do the source, the facts and the script (steps 1–4 below) without asking anything. **Facts come before the script.**
3. **Stop 1: the whole script.** Show the person, in a few lines: the main idea in one sentence, the route, the one big object of each scene, and the whole script. Ask for an OK or changes. **Build nothing before the OK on the whole script**: no voice, no scenes, no storyboard. If they change a line, show the changed script again.
4. Make the voice and the picture (steps 5–8).
5. **Stop 2: stills before the full render.** Film: the key stills (`pt film <name> keys`, plus `pick` for the moments that matter). Storyboard: the contact sheets the check printed. Look at them yourself first and fix what is wrong, then show them and ask whether to render.
6. Render, then **review the finished file itself**, not the code: `pt film <name> review` for a film (sheets, cue frames, the 2 Mbit/s test, loudness), the contact sheets for a storyboard. Fix and render again if a frame does not show what its words say. Open the video, write `post.md` next to the script (below), and reply with the video's path, its length, what the review found and the post text.

If the person says "no stops" or "just make it", skip both questions, but still look at the stills and the review yourself.

## The rules that make it clear

1. **The house look.** Pure black page, warm white `#F2EDE4`, one gold `#D4A84B` for the thing in focus. No blue, no glow, no gradients, no colour per item. In a film these are `WHITE` and `GOLD`; in a storyboard, the default `night` theme.
2. **One big moving object per scene**, filling most of the frame, not small icons in a void. It moves for a reason: it grows, turns, bends, is cut, is measured. Carry it across cuts (the next scene starts on the last camera of the one before), so the video is one continuous stage, not slides. In a storyboard video the object is the one picture (a tower of layers, the example sentence with arcs, the system diagram), and every later point happens on it; for mathematics and data, a short run of scenes drawn from numbers (`hero`, `matrix`, `plot`, `geo`, `sheets`, `icons`), computed by a small script as `${CLAUDE_PLUGIN_ROOT}/examples/vp-vnp/build.py` does.
3. **The picture shows what the voice says, at the word it says it.** Every change is cued to a word of the narration: `cue('the corner')` in a film, `"9:spider"` in a storyboard. If a sentence has no visible change, rewrite the sentence or add the change.
4. **On-screen words are names and numbers only**: a label on the thing (`corner`), a value (`0.90`, `106/45`), the author and the link on the end card, one quote when the quote is the point. The voice carries the sentences; never put a sentence of the narration on screen, and never let text pile up. No formulas in the narration.
5. **A term appears only when its thing is already on screen.** Say "that middle stretch is the workspace" while the band lights up, not before.
6. **Real numbers.** Every number on screen is computed from the source's own formulas, with the equation or page in a comment; a chart that is only a sketch says "schematic" on screen.
7. **Calm motion.** About one change per second, eased in and out, things keep their place. Nothing flashes for decoration.
8. **Captions.** A storyboard video burns in one caption line (feeds autoplay muted). A film shows none: its picture carries the meaning.

## Facts

- Write `facts.md` before the script: every claim the video will make, with the source's exact words and its place (page, section, figure or equation).
- Every line of the narration rests on facts.md. If a number is not in the source, compute it from the source's formulas and say so in facts.md, or drop it.
- Mark what is yours (a check you computed, a plain-language gloss) as yours.
- The video is about the source, not from it: never present it as made by the authors or their company. Credit the authors and link the source on screen. Don't publish the source's text or PDF with the video's files.
- Opinions stay attributed: "the authors argue", "the paper says". Do not take sides. A preprint is a proposal: say "proposes", "argues".

## Steps

The video's folder is `<home>/videos/<name>/`, where `<name>` is short kebab-case.

1. **Source.** `pt ingest <name> <link or file>` writes `source.md` and prints the outline. Read the outline first, then the parts you need. X threads and Articles need a logged-in browser: ask the person to paste the text into a `.md` file, or read the page in their browser if you have a browser tool and they agree, then `pt ingest <name> <file> --kind post`.
2. **Format.** Pick the beat sheet by kind: `${CLAUDE_PLUGIN_ROOT}/docs/formats/paper.md`, `essay.md` or `post.md`.
3. **Facts.** Write `facts.md` in the video's folder (above).
4. **Script.** Write `script.txt` (formats below). Short sentences, spoken American English, one idea per sentence. Check each line against facts.md. *(Stop 1.)*

A film (`${CLAUDE_PLUGIN_ROOT}/docs/film.md`, "The workflow"):

5. **Voice: one clip per scene.** `pt film <name> lines` writes each scene's text to `voice/lines.json`. Free voice: `pt film <name> tts af_heart`. Own files or another TTS: save one WAV per scene as `voice/<id>.wav`; a word-timestamp transcription of a clip goes next to it as `voice/<id>.words.json`.
6. **Cues.** List each scene's key words in `voice/cues.json`, then `pt film <name> cues` fills in each clip's length and the word times.
7. **Scenes.** Write `film.json` and `src/` as the example does (`src/index.ts`, `Root.tsx`, `timing.ts`, `scenes/`), importing the engine from `papertalk/kit/3d`. Every frame is a pure function of the frame number: no clocks, no `Math.random`, no state between frames.
8. **Stills.** `pt film <name> keys` and `pt film <name> pick NAME '[["s04",10.7]]'`. Fix until each still shows what its words say. *(Stop 2.)*
9. **Render and review.** `pt film <name> make`: the picture, the voice track (−16 LUFS, true peak under −1 dB), the two together in `<home>/out/<name>.mp4`, and the review in `<home>/out/<name>/review/`. Look at its sheets and cue frames.

A storyboard:

5. **Voice.** With the free voice or own files: `pt voice <name>` (own files: `pt voice <name> --chunks` prints the text per take; ask the person for the WAVs, then `pt voice <name> take-1.wav …`). With ElevenLabs, use the `papertalk_voice` tool of this plugin's MCP server instead: it holds the key, the Bash tool doesn't.
6. **Storyboard.** Write `storyboard.json` (`${CLAUDE_PLUGIN_ROOT}/docs/storyboard.md`): the one picture and every change cued to a word. For a sentence-shaped idea, use the row (the example sentence) and its elements. For a system, loop or argument, draw the final frame as one SVG next to the storyboard and reveal it part by part (`${CLAUDE_PLUGIN_ROOT}/docs/svg.md`). For mathematics or data, write the scenes from a build script. Worked examples: `${CLAUDE_PLUGIN_ROOT}/examples/`.
7. **Check.** `pt check <name>` renders each moment small and reports overlapping or cut-off text. Fix and repeat until it says "no overlaps, nothing cut off". Then look at the contact sheets once, as a viewer: does each frame show what its caption says? *(Stop 2.)*
8. **Render.** `pt render <name>` writes `<home>/out/<name>.mp4` in about 1–2 minutes.

**Renders: one at a time, never two in parallel, with at most 2 Chrome tabs** (`PAPERTALK_CONCURRENCY`, default 2). Laptops with 16 GB run out of memory with more. Run a long render in the background and wait for it; don't start another render, check or still meanwhile.

## script.txt

A film: one numbered scene per beat, with what is on screen and what the voice says.

```
1. HOOK
   Picture: in the dark, a flash at one point: a cone of light opens upward. From above, a second cone closes down on it.
   Voice: "This is a diamond of spacetime. A paper posted this week proposes building quantum gravity out of it."
```

A storyboard:

```
# A The silent step
"The number of legs on the animal that spins webs is..."
Eight. To get there, you thought "spider". But nobody said "spider".
# B The tower and the lens
Picture the model as a tower. The question goes in at the bottom.
Figure {35|thirty-five}: a safety test, read from the inside.
```

- `# Title` starts a block. Blocks are the beats.
- One line = one caption phrase, 1–3 short sentences. Lines are numbered from 1 for cues.
- `{shown|spoken}`: the caption shows the first, the voice says the second.

## post.md

The text to post with the video, under 280 characters before the link:

```
<the hook: the source's most surprising point, one sentence>

<what the video walks through, one line>

<title> by <authors>: <link>
```

No hashtags, no "thread", no emojis unless the person asks. Credit the authors; don't write as if you were them.

## Time budget

Storyboard: source and facts about 3 minutes, script about 2, voice 1–2, storyboard and check about 3, render about 2.
Film: facts and script take longer because every line must hold up (15–30 minutes); the scenes are most of the work; the full render is the slow step, so make it once, after the stills are approved. If a scene takes much longer than the others, its picture is probably too complicated: simplify it.
