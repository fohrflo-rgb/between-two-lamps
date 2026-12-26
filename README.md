# Between Two Lamps

One pile of blocks. Two lamps. Two people who remember it differently.

Two grown grandchildren sit at a table with their grandfather's box of wooden blocks. The warm lamp throws a shadow on one wall, the cool lamp on the other. You build a single pile that has to be right on both walls at once: a candle from her side, a boot from his. With every finished pile they talk a little more.

Twelve puzzles, about twenty minutes, nothing to install.

## How to play

| | Mouse | Touch | Keyboard |
|---|---|---|---|
| Set a block | click the table or the face of a block | tap | arrow keys, `Q`/`E` for height, `Space` |
| Take one back | right-click | "Take away", then tap | `Space` on a block |
| Look around, also from behind and below | drag | drag | `W` `A` `S` `D` |
| Undo, hint, sound | buttons | buttons | `U`, `H`, `M` |

The pencil drawing on each wall is what its shadow should become. A red cross marks shadow that does not belong there. A block needs a neighbour or the table; whatever loses its hold falls. From the tenth puzzle on, a third lamp hangs from above and the tabletop counts as well.

## How it is made

- **The shadows are real.** Each lamp is a light with its own shadow map in Three.js. Nothing on the wall is painted except the pencil.
- **The answer is a song.** When both shadows are right, the walls are read as a score: columns are time, rows are pitch, one wall per hand.
- **Every puzzle can be solved.** `node tools/solve.mjs` searches for a standing pile for each pair of drawings and writes `src/answers.json`. The hint button uses that answer.
- **Sound** is synthesised in the browser with WebAudio. Only the two voices are files.
- No tracking, no server, no account. Progress stays in the browser.

## Run it

```
npm install
npm run dev
npm test
```

Browser tests (needs Playwright and Chromium): `PW=<path to playwright> CHROME=<path to chromium> node e2e/play.mjs hands <url>` and the same with `hints`.

## Use of AI

Idea, puzzles, dialogue, code and synthesised sound were made with Claude Code (Anthropic). The two voices are Kokoro-82M (`bf_emma`, `bm_george`, Apache 2.0), generated on a local computer with `tools/voices.py`. The narrator of both films is another voice of the same model (`am_michael`, `tools/narrate.py`). No image generator was used; everything you see is drawn by code.

## Licence

MIT. Fonts: Literata and Caveat (SIL Open Font License). Three.js: MIT.
