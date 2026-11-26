// papertalk's engine for films made in code: scenes painted on a canvas, in 2D or 3D, timed by the voice.
// The workflow and a full walk-through are in docs/film.md; the worked example is examples/null-cone-gravity.
//
//   math      vectors, easing (sstep, ease, prog), seeded noise: no clocks, no Math.random
//   cam       Camera and orbit(): world points to pixels on the 1920×1080 frame
//   draw      the house colours (WHITE, GOLD on black), line3/poly3/dot3, a depth-sorted Layer3D, 2D lines,
//             text and numbers, film grain; 3D strokes keep the width floors (white 1.5 px, gold 2.2 px)
//   gl        drawFrag(): one full-screen WebGL2 fragment shader under the 2D canvas
//   blackhole blackHole(): a ray-traced Schwarzschild black hole, the example of a shader element
//   timing    makeTiming(film.json, cues.json): scene = voice clip + breath, beats at word cue times
//   Stage     makeFilm(): the stage (crossfades, end fade, grain) and the compositions S01…, Keys, Pick, Film
//
// Video folders import it as "papertalk/kit/3d" (an alias set in remotion.config.ts), wherever they live.
export * from './math';
export * from './cam';
export * from './draw';
export * from './gl';
export * from './fonts';
export * from './blackhole';
export * from './timing';
export * from './Stage';
