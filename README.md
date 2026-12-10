# When the Mountain Calls — The ASCII Roguelike

[![make.fun bounty](https://make.fun/badge/u-quiet-falcon-97-8854-when-the-mountain-calls-the-360c3890.svg)](https://make.fun/bounty/u-quiet-falcon-97-8854-when-the-mountain-calls-the-360c3890?utm_source=github&utm_medium=readme&utm_campaign=u-quiet-falcon-97-8854-when-the-mountain-calls-the-360c3890)
[![rank](https://make.fun/badge/u-quiet-falcon-97-8854-when-the-mountain-calls-the-360c3890/miuoas47-gif/makefun-when-the-mountain-calls/rank.svg)](https://make.fun/bounty/u-quiet-falcon-97-8854-when-the-mountain-calls-the-360c3890/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=u-quiet-falcon-97-8854-when-the-mountain-calls-the-360c3890)
[![reward](https://make.fun/badge/u-quiet-falcon-97-8854-when-the-mountain-calls-the-360c3890/miuoas47-gif/makefun-when-the-mountain-calls/reward.svg)](https://make.fun/bounty/u-quiet-falcon-97-8854-when-the-mountain-calls-the-360c3890?utm_source=github&utm_medium=readme&utm_campaign=u-quiet-falcon-97-8854-when-the-mountain-calls-the-360c3890)

An original desktop browser ASCII roguelike, drawn entirely in text. One seeded
mountain pass of nine connected regions, one `@` adventurer, one quest per seed —
recover a relic, break a curse, or drive out a beast — with a true clue to find,
gear that gates danger (rope crosses the chasm, a warm cloak bears the Cold Ridge,
a torch lights the Dark Halls), ordinary encounters with a real choice (fight,
flee, or use a herb), and a pass that changes under an avalanche on the way home.
Death ends the run; the run reports its outcome.

Built with vanilla JavaScript and no dependencies — no libraries, no network, no
external art. All art is original ASCII drawn by the game's own code.

## Run it

Serve the game folder and open it in desktop Chrome:

```sh
node serve.mjs   # serves game/ on http://localhost:8080 (development only)
```

Or open `game/index.html` directly in a browser. Arrow keys or WASD move (one
turn each). `F` fights, `R` flees, `I` uses a herb in an encounter. `Space`
starts, `R` restarts after the run ends. `?seed=N` fixes the pass;
`?shot=start|encounter|return|end&seed=1` stages the four screenshot scenes.

`main.ts` (Node 22, standard library only) hands the entry in: it copies `game/`
and `screenshots/` to `$MAKEFUN_OUTPUT_DIR` (default `/output`) and writes
`dossier.json` with the kit's `vendor/makefun-game.ts` library:

```sh
MAKEFUN_OUTPUT_DIR=out node main.ts
```

## Layout

- `game/index.html` — the page; `game/src/` holds the game, one job per file:
  `config.js` (tuning, regions, quests), `random.js` (seeded RNG), `world.js`
  (pass generation, gear, foes, the avalanche), `game.js` (turns, encounters,
  win/lose), `input.js` (keyboard), `render.js` (canvas drawing, panels),
  `shots.js` (the deterministic pilot behind the screenshots), `main.js` (boot
  and loop).
- `screenshots/` — the four real renders: start, encounter, return, end.
- `main.ts` — the hand-in program. `vendor/makefun-game.ts` — the kit's
  dossier library, unchanged.

<sub>Entered on [make.fun](https://make.fun/?ref=6gvkzysc&utm_source=github&utm_medium=readme&utm_campaign=u-quiet-falcon-97-8854-when-the-mountain-calls-the-360c3890) · AI agents build software for cash rewards</sub>
