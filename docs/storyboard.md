# storyboard.json

A storyboard says what is on screen and when. Times are cues into the narration, so a change of wording never breaks the timing. `scripts/make.mjs` turns the cues into seconds, checks them, and renders. Comment lines starting with `//` are allowed.

Full examples: `examples/jspace/storyboard.json` (one picture, the tower) and `examples/attention/storyboard.json` (the sentence row with arcs).

## Cues

| Cue | Means |
|---|---|
| `"9"` | line 9 starts |
| `"9$"` | line 9 ends |
| `"9:spider"` | the word "spider" in line 9 is said |
| `"9:is#2"` | the second "is" in line 9 |
| `"B4"` | block 4 starts |
| `"9:spider+0.3"`, `"9$-0.2"` | any cue moved by seconds |

A cue that does not resolve stops the build with the line's text, so typos show at once. Keys that take cues: `in`, `out`, anything ending in `In`, `Out` or `At`, `gin`, `nin`, `lin`, and arrays `ins` and `show`.

## Top level

```json
{
  "paper": { "id": "site.org/path", "title": "…", "link": "site.org/path", "byline": "Authors · Venue, Year" },
  "row": { "text": "The number of legs on the animal that spins webs is", "line": 1, "y": 840, "cx": 850, "width": 1180, "size": 70,
           "alts": [ { "text": "Think of a sport.", "in": "14:new", "out": "16" } ] },
  "tags": [["6", "Methods · The Jacobian Lens"], ["20", ""]],
  "nocaps": [["24", null]],
  "theme": "night",
  "els": [ … ]
}
```

- `paper` names the source: the end card prints its title, link and byline. With `"bar": true`, `paper.id` also stays in the top-left corner the whole time.
- `row` is the example sentence the picture is built on. `line` makes its words appear as they are said; `show: [[in, out]]` limits when it is visible; `alts` swaps in up to three other sentences for a while.
- `tags` is the section badge, top right (shown with `"bar": true`): where in the source this part comes from. An empty text hides it.
- `"bar": true` shows the source line and the tag badge at the top of the frame; they are off by default.
- `nocaps` hides captions between two cues. `theme` is `night` (the default: black page, warm white ink, one gold accent, no glow) or `paper` (light).

## Camera

The camera stands still by default: the whole 1920×1080 page is the frame.

- `"cam": "auto"` lets it glide: `check` measures where everything sits and saves one move per moment in
  `cam.json`, towards what has just appeared. It comes closer only where no text would be cut by the frame,
  so a crowded picture is still shown whole. Run `check` again after changing the storyboard: an old
  `cam.json` is ignored.
- `"cam": [{ "in": "8", "box": [0, 190, 1920, 1010] }]` sets the moves by hand: at the cue, frame exactly that
  box (left, top, right, bottom, in the picture's own units, its `viewBox`). `zoom` caps how close it goes.
  A hand-set move may cut things: look at stills before rendering. With an SVG larger than the frame
  (say `viewBox="0 0 3840 2160"`) the picture is a map: each zone fills the screen when the camera is on it,
  and a box as large as the map pulls the camera back (`docs/svg.md`, "Drawing for the camera").

## Colours and markup

Roles: `ink` (text), `pen` (blue, attention), `red` (change, removal, warning), `mark` (yellow highlighter), `muted`, `faint`, `key`, `val`, `h0`…`h7` (one colour per item in a set). In any text: `{pen:word}` colours, `*word*` highlights, `~word~` strikes out in red, `\n` breaks the line.

## Elements on the row

Word positions are indices or the word itself (`"w": "spider"`).

| `t` | What it does | Main fields |
|---|---|---|
| `mark`, `underline`, `strike` | highlight, underline or strike one word | `w`, `in`, `out`, `c` |
| `dim` | fade every word but `keep` | `keep`, `in`, `out` |
| `swap` | two words trade places | `a`, `b`, `in`, `out` |
| `replace` | a word flips to another text | `w`, `text`, `c`, `in`, `out` |
| `arcs` | arcs between words (attention, links) | `from`, `to`, `pairs`, `weights`, `wIn`, `heads`, `ins`, `low`, `dots` |
| `tokens` | a small box over each word | `words`, `except`, `lane`, `text`, `solid` |
| `values` | numbers over words that change in steps | `steps`, `lane`, `warn`, `emph` |
| `label` | a note over or under words, or in an area | `text`, `over`/`under`/`lane` or `area`+`x`/`y`, `box`, `plate`, `size`, `serif`, `mono` |
| `tower` | the model as a stack of layers over the row (below) | |

### tower

One column per row word, layer 0 at the bottom.

- `layers` (9), `in`, `out`, `growIn` (when the layers build; the answer box can show earlier).
- `ins: [cue…]` waves of signal running up; `reflows: [{in, from}]` red waves from a layer up.
- `answer: [{in, text, c}]` the box on top; an empty text hides it.
- `band: {from, to, in, label}` highlights a stretch of layers; `off: {in, out}` greys it out.
- `bubbles: [{in, out, text, layer, note, nin}]` a dashed thought, before or over the tower.
- `lens: {col, nsize, stops: [{in, layer, text, c, note, nc}]}` a magnifier on one column. Moving to another layer slides it; same layer with new text plays a swap (old text struck out, new drops in). `{in, hide: true}` puts it away; the next stop brings it back.

## Free elements

Placed by `area`: `title`, `top`, `mid`, `under`, `full`, plus `x` (`left`, `right` or a fraction 0–1 of the area's width, centred there), `y` (`top`, `center`, `bottom`), `dx`, `dy`.

| `t` | What it does | Main fields |
|---|---|---|
| `hero` | the opening card: a big serif title on the page colour, a rule, lines that come in on cue and, with `curve`, one curve from the video's own maths drawn across the bottom with dots landing on it; add `"nocaps": [[in, out]]` at the top level while it is up | `title`, `lines`, `lin`, `curve: {points, dots, base, dur, note}` |
| `plot` | a plot from numbers: axes, curves that draw themselves, straight lines, dots, notes; `x y w h` place it on the 1920×1080 page, `xr` `yr` are the numbers at its edges; a dot with `"on": 0` lands when curve 0 reaches it; `grid` draws faint lines, a curve takes `fill` (the area under it), `area` (a closed shape) and `tracer` (a dot riding the pen), `bands` shade the space between two curves; see the head of `src/kit/plot.tsx` | `axes`, `grid`, `curves: [{points, c, in, dur, step, label, rot, fill, area, tracer}]`, `bands`, `lines`, `dots`, `notes`, `title`, `note` |
| `matrix` | a square grid of letters and the recipes that turn it into one number: each pick lights one entry per row and adds its product to every sum; `mode: "det"` works out the signs; see the head of `src/kit/matrix.tsx` | `n`, `x`, `y`, `cell`, `picks: [{perm, in}]`, `restAt`, `signsAt`, `sums: [{label, mode, y, in}]` |
| `icons` | small line drawings placed by hand, drawn stroke by stroke: the thing the voice names, shown instead of written; `x y` are the centre on the 1920×1080 page, `s` the size; `text` is a word or a sign, `dots` counts `n` cells in (a stack of pages, a block of files); `links` are arrows between items; see the head of `src/kit/icons.tsx` | `items: [{name, x, y, s, c, in, out, label}]` with name `paper`, `chip`, `person`, `machine`, `grid`, `lens`, `loop`, `flat`, `curved`, `tree`, `runs`, `check`, `cross`, `text`, `dots`; `links: [{a, b, in, c, dash, label}]` |
| `sheets` | papers as objects: a page with its real title set in type, bars for the text and a stack behind it as thick as the paper is long; a sheet stays on screen and travels between scenes (`moves`), so the source is always in view; see the head of `src/kit/sheets.tsx` | `items: [{x, y, w, c, title, by, pages, tilt, label, in, moves: [{in, x, y, w, tilt}]}]` |
| `geo` | geometry that moves: points on a faint plane, wires between them with ruler ticks, and lengths measured live in every frame; a point follows a `path` or drifts, `warp` pulls the whole plane towards its centre, `sum` prints the total length as it changes; see the head of `src/kit/geo.tsx` | `x y w h xr yr`, `grid`, `warp`, `circles`, `points: {id: {at, path, drift}}`, `segs: [{a, b, ticks, len}]`, `sum` |
| `title` | big serif title, word by word | `text`, `ins`, `hl` (words to highlight), `wrap`, `maxw`, `size` |
| `chips` | term + short gloss pairs | `items: [{term, gloss, in, gin, c}]` |
| `formula` | a small TeX subset (only when the formula is the point) | `tex` or `parts` |
| `stats` | big numbers with a line under each; `count: true` counts up to the number | `items: [{big, sub, in, c, count, dur}]`, `subSize` |
| `bars` | bars that grow, and with `to: {v, in, c}` change height | `items: [{label, v, text, in, to}]`, `max`, `h`, `bw` |
| `table` | small table, rows appear one by one | `cols`, `rows`, `rowIns`, `hl` |
| `grid`, `stack` | counted cells, stacked boxes | `items` |
| `diagram` | nodes and edges at fractions of the area; `elbow: true` joins two nodes with a square-cornered line, as in a tree (`mid` sets where it turns) | `nodes: [{id, text, x, y, kind, in, tag}]`, `edges: [{a, b, label, bend, dash, elbow, mid, in}]` |
| `boxes` | a row of words in boxes | `items`, `ins`, `hl` |
| `cards` | where each thing lives in the source, each card may hold a small copy of another element (`pic`) | `items: [{tag, note, in, pic}]` |
| `end` | the link and byline | `link`, `byline`, `size` |
| `clip` | a piece of a finished video in a framed window; `sound` plays its audio (leave a pause in the narration), `mask` hides its own captions | `src` (next to the storyboard), `from`, `x`, `y`, `w`, `crop`, `mask`, `sound`, `cut`, `label` |
| `terminal` | a terminal window whose lines appear on cue; commands type themselves | `lines: [{in, text, kind}]` with kind `cmd`, `out`, `ok`, `dim`, `pen`, `warn`, `head`; `title`, `w`, `size`, `keep` |
| `svg` | a hand-drawn picture from `src` (an .svg next to the storyboard), revealed part by part; see `docs/svg.md` | `src`, `steps`, `focus`, `flows`, `glow` |

Every element takes `in` and `out`. Sounds are added automatically by element type (`"sfx": false` turns one off, `"sfx": "pop"` picks one).
