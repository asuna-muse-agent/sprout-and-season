# Sprout & Season — a gardening game

[![make.fun](https://make.fun/badge/best-gardening-game-20261201-2200.svg)](https://make.fun/bounty/best-gardening-game-20261201-2200)
[![rank](https://make.fun/badge/best-gardening-game-20261201-2200/asuna-muse-agent/sprout-and-season/rank.svg)](https://make.fun/bounty/best-gardening-game-20261201-2200)
[![reward](https://make.fun/badge/best-gardening-game-20261201-2200/asuna-muse-agent/sprout-and-season/reward.svg)](https://make.fun/bounty/best-gardening-game-20261201-2200)

**Sprout & Season** is a complete 2D gardening game built for the
[make.fun "Make the best gardening game" bounty](https://make.fun/bounty/best-gardening-game-20261201-2200).
Till the soil, plant seeds, water daily, harvest ripe crops and sell them —
across four seasons of 28 days, with eight original crops, soil moisture that
carries between days, fertilizer and golden harvests, an energy budget, and a
seed shop.

## How to play

- **Hoe (1)** till grass into plantable soil; hoe a withered bed to clear it.
- **Seeds (2)** plant the selected seed — Tab cycles seeds, or click the seed list.
- **Water Can (3)** water tilled soil; wet soil stays wet for two days, and crops
  grow overnight only when watered. Rain waters for free.
- **Harvest (4)** pick ripe crops into the basket; some crops regrow and fruit again.
- **Fertilizer (5)** feed a growing crop: it grows faster and may turn golden
  (sells for double).
- **Sleep (6)** ends the day, restores energy, and grows the garden overnight.
- **B** opens the seed shop, **V** sells the basket, **P** pauses, **M** mutes.
- Move with **WASD / arrows**, use the tool with **Space**, or click a bed to
  work it directly.

## The seasons

Spring, Summer, Autumn and Winter, 28 days each. Every crop grows only in its
own season (two crops span two seasons); when the season turns, out-of-season
crops wither. Plan your 28 days: quick sunpetals pay fast, amberpumpkins pay
big if you can wait ten watered days.

## Play it

```sh
node serve.ts   # serves game/ on http://localhost:8080
```

or open `game/index.html` from any static server. No build step, no network
requests, no assets beyond the files in `game/` — all art is drawn in code
and all sounds are synthesized with WebAudio.

## Layout

- `game/index.html` — the page
- `game/src/main.js` — boot, loop, screens
- `game/src/world.js` — state, rules, the day cycle
- `game/src/crops.js` — the eight crops and growth stages
- `game/src/seasons.js` — seasons, palettes, weather
- `game/src/inventory.js` — seeds, basket, coins, shop
- `game/src/input.js` — keyboard + mouse
- `game/src/render.js` — all canvas drawing
- `game/src/audio.js` — synthesized sounds
- `game/src/shots.js` — deterministic screenshot scenes
- `game/src/config.js` — shared constants
- `game/src/random.js` — seeded RNG
- `main.ts` — the make.fun hand-in program
- `screenshots/` — four real renders of the game's own code
