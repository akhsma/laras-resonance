# LARAS — tune your deck like a gamelan

[![make.fun · best-roguelike-deckbuilder-game-20261212-1600](https://make.fun/badge/best-roguelike-deckbuilder-game-20261212-1600.svg)](https://make.fun/bounty/best-roguelike-deckbuilder-game-20261212-1600?utm_source=github&utm_medium=readme&utm_campaign=best-roguelike-deckbuilder-game-20261212-1600)
[![rank](https://make.fun/badge/best-roguelike-deckbuilder-game-20261212-1600/akhsma/laras-resonance/rank.svg)](https://make.fun/bounty/best-roguelike-deckbuilder-game-20261212-1600/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-roguelike-deckbuilder-game-20261212-1600)
[![reward](https://make.fun/badge/best-roguelike-deckbuilder-game-20261212-1600/akhsma/laras-resonance/reward.svg)](https://make.fun/bounty/best-roguelike-deckbuilder-game-20261212-1600?utm_source=github&utm_medium=readme&utm_campaign=best-roguelike-deckbuilder-game-20261212-1600)

A complete, original roguelike deckbuilder that plays offline in a desktop browser.
You are a gamelan tuner crossing a shadow-puppet mountain at night. Every card rings
one of five pelog tones (1 Ji, 2 Ro, 3 Lu, 5 Ma, 6 Nem). **Match the previous card's
tone to build Resonance** — each stack adds +3 damage to attacks and +3 Block to
skills — then **cash it all in with a gong card**, or let it decay by half at end of
turn and plan the chain across turns. The mountain remembers what you do in events,
and the Keeper of the Last Gong reacts to it.

## What's inside (verified by `node tests.mjs`)

- **48 distinct cards** (starter/common/uncommon/rare, every one upgradeable),
  card rewards (choose 1 of 3 or skip), deck view with tone counts
- **18 foe types** across 3 acts, including **3 elites** and the final boss
  Ratu Laras — all with visible intents (attack/block/buff/mute/summon), HP bars
  and status chips (Cracked +50% taken, Muted −25% dealt, Rust, Tempo)
- **3 acts × 5 floors = 15-floor branching map**: battles, elites, events, shops,
  rests (heal or tune/upgrade a card), treasure, gatekeepers, and the summit boss
  that ends the run — win screen with score/grade, death screen with run stats
- **12 heirlooms** with real passive effects, **8 events** whose choices leave
  Memory marks that change later events, shop prices and the final boss,
  **6 offerings** (one-use consumables), gold economy, card removal
- Seeded runs (`?seed=` in the URL, shown in game), synthesized WebAudio gong/card
  sounds (no assets), original SVG shadow-puppet art, fully offline static files
- A greedy autopilot in the test suite plays full runs: it wins about a third of
  40 seeds and reaches act 3 in most — challenging, not impossible

## Controls

Mouse, or keys: **1–9** play a card · **E / Space** end turn · **D** deck ·
**M** map · **H** help · **U** mute · **Esc** close overlay.
Click a foe to target it. Cards that match your last tone glow gold, and the green
line on each card previews exactly what it does right now.

## Run it

```sh
node serve.ts          # then open http://localhost:8080
# or just open game/index.html in Chrome
node tests.mjs         # full test suite + autopilot balance + dossier check
mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts   # build the make.fun dossier
```

Requires Node 22+ for `serve.ts` / `main.ts` / tests. The game itself is plain
static HTML/CSS/JS under `game/` with no build step and no network requests.

## Layout

- `game/index.html` — page + all styling
- `game/src/data.js` — tones, 48 cards, 18 foes, 12 heirlooms, 8 events, 6 offerings
- `game/src/engine.js` — pure game logic (map, combat, Resonance, economy, memory);
  the browser UI and the Node tests drive the same code
- `game/src/main.js` — DOM rendering, input, overlays, damage floaters
- `game/src/art.js` — original SVG silhouettes and glyphs
- `game/src/audio.js` — synthesized WebAudio gongs
- `game/src/shots.js` — deterministic screenshot scenes (`?shot=cover|battle|map|reward`)
- `main.ts` / `serve.ts` — dossier builder / local static server
- `tests.mjs` — test suite; `screenshots/` — the four entry screenshots

MIT licensed (see `LICENSE`). `vendor/makefun-game.ts` is the make.fun kit library,
copied unchanged.
