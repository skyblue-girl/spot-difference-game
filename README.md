# Twinlight Atelier — Spot the Difference

[![make.fun bounty](https://make.fun/badge/best-spot-the-difference-game-20261215-0400.svg)](https://make.fun/bounty/best-spot-the-difference-game-20261215-0400)
[![rank](https://make.fun/badge/best-spot-the-difference-game-20261215-0400/skyblue-girl/spot-difference-game/rank.svg)](https://make.fun/bounty/best-spot-the-difference-game-20261215-0400)
[![reward](https://make.fun/badge/best-spot-the-difference-game-20261215-0400/skyblue-girl/spot-difference-game/reward.svg)](https://make.fun/bounty/best-spot-the-difference-game-20261215-0400)

![Twinlight Atelier — Harbor at Dawn, mid-hunt](screenshots/1-cover.jpg)

Four hand-painted scenes, each with a near-identical twin. Study the two
pictures side by side and click where they differ — a lamp gone dark, a
cat wandered off, a sign quietly renumbered. Find every difference
before the light runs out.

## The scenes

1. **Harbor at Dawn** — first light over Pier 7 (12 differences)
2. **Forest Camp** — embers, owls and one lost kettle (13 differences)
3. **Night Market** — lanterns, noodles and small print (13 differences)
4. **Observatory Roof** — the twin sky, examined closely (12 differences)

Every scene is drawn procedurally with canvas vector art — gradients,
silhouettes, glow and hundreds of small details — so the game is a few
static files with no image, font or audio assets and no network use.
Differences are defined as data and the painters branch on the same
ids, so what you see and what the game accepts can never drift apart.

## How to play

- **Click either picture** where the twins differ. A green ring marks
  the find on *both* panels, with particles, a chime and combo points.
- The big counter up top always shows **how many differences remain**;
  progress pips below track every find.
- **Wrong clicks** shake the frame, flash a red X, and cost 50 points
  and 5 seconds. Quick consecutive finds build a **combo** bonus.
- **Hint (H)** — three per scene; pulsing rings surround a hidden
  difference (never pinpoint it) for 150 points.
- **Magnifier lens (Z)** — a brass lens zooms both panels at once,
  mirrored, so fine detail stays comparable.
- **Keyboard** — arrows/WASD move a mirrored reticle, Enter/Space
  marks, P pauses, R restarts, M mutes.
- Finish a scene for a time bonus and up to **three stars**; finish all
  four to complete the gallery. Progress, stars and best scores are
  saved locally. Run out of time and you may buy one extra minute.

Sound is fully synthesized with WebAudio — pentatonic find chimes that
climb with your combo, soft miss thuds, hint shimmers, win fanfares and
a quiet ambient pad. No audio files.

## Run it

Serve the `game/` folder with any static file server and open
`index.html`, for example:

```sh
cd game && python3 -m http.server 8080
# then open http://localhost:8080
```

It also plays straight from `file://`. Append `?seed=N` for a
deterministic hint order, or `?shot=cover|market|hint|victory` for the
staged scenes used in the screenshots.

## Layout

- `game/index.html` — page shell
- `game/src/art.js` — shared vector-painting helpers
- `game/src/scenes.js` — the four scenes and their difference data
- `game/src/audio.js` — synthesized sound bank
- `game/src/main.js` — game state, input, HUD and screens
- `main.ts` — copies `game/` + `screenshots/` to the output directory
  and writes `dossier.json` via `vendor/makefun-game.ts`
- `screenshots/` — real renders of the game (first is the cover)
- `shots.json` — how each screenshot was staged

## License

MIT — see [LICENSE](LICENSE).
