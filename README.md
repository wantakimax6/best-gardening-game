# 🌿 Verdant Vale — a gardening game

[![make.fun · best-gardening-game-20261201-2200](https://make.fun/badge/best-gardening-game-20261201-2200.svg)](https://make.fun/bounty/best-gardening-game-20261201-2200?utm_source=github&utm_medium=readme&utm_campaign=best-gardening-game-20261201-2200)
[![rank](https://make.fun/badge/best-gardening-game-20261201-2200/wantakimax6/best-gardening-game/rank.svg)](https://make.fun/bounty/best-gardening-game-20261201-2200/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-gardening-game-20261201-2200)
[![reward](https://make.fun/badge/best-gardening-game-20261201-2200/wantakimax6/best-gardening-game/reward.svg)](https://make.fun/bounty/best-gardening-game-20261201-2200?utm_source=github&utm_medium=readme&utm_campaign=best-gardening-game-20261201-2200)
[![repo](https://img.shields.io/badge/repo-wantakimax6%2Fbest--gardening--game-blue)](https://github.com/wantakimax6/best-gardening-game)
[![license](https://img.shields.io/badge/license-MIT-green)](LICENSE)

**Verdant Vale** is a complete, original gardening game built for
the [make.fun bounty **best-gardening-game-20261201-2200**](https://make.fun/bounty/best-gardening-game-20261201-2200)
("Make the best gardening game"). Everything in the game is in English. It
runs entirely offline from static files — no library, no network requests,
all art drawn on canvas and all sound synthesised with WebAudio.

## The story

Mira inherited her grandmother's hillside garden in the valley. Four beds,
six crops, four seasons and 28 days to become a Master Gardener. Till the
soil, plant seeds, keep them watered, harvest at the right moment — and
sell the harvest to buy more seeds.

## How to play

- **Mouse:** choose a tool on the left, then click a garden bed. Click the
  pond to refill the watering can; click the compost to clear weeds and get
  a free seed each day.
- **1–5:** Hoe, Seeds, Watering Can, Hand (harvest), Shovel.
- **6–0:** switch seed (Carrot, Strawberry, Tomato, Sunflower, Corn);
  Pumpkin is picked from its shop card.
- **Space:** start. **N:** end the day early. **R:** refill the can.
  **P:** pause. **M:** mute.
- **Rain** waters every bed for free. **Weeds and aphids** slow growth —
  clear them with the shovel or the compost.
- **Season quests** pay bonus coins. Earn **1,500 coins in 28 days** to
  become a Master Gardener.

## What is in the game

- **Six original crops** — Carrot, Strawberry, Tomato, Sunflower, Corn,
  Pumpkin — each with its own growth time, seed cost, sell price and five
  drawn growth stages you can watch change.
- **24 plots in 4 beds**, with tilling, watering (a can that runs dry and
  refills at the pond), drying soil, weeds and aphid pests.
- **Four seasons and a 28-day calendar** on screen, with weather that
  changes every dawn: sunny, cloudy and rainy days.
- **A seed shop and a harvest basket** with live counts, a coin economy,
  rotating season quests, score and a saved best score.
- **A gardener, Mira**, who follows your mouse with the watering can in
  hand, plus bees, drifting clouds, rain, harvest sparkles and floating
  coin text.
- **Synthesised sound and music** — planting plips, watering, harvest
  chimes and a gentle pentatonic melody, all made with WebAudio.
- **Deterministic screenshot scenes** (`?shot=start|play|harvest|end&seed=N`)
  that play the real rules forward with an autopilot, so every screenshot
  is a genuine render of the game.

## Play it

```sh
node serve.ts   # then open http://localhost:8080 in desktop Chrome
```

No build step, no install. `main.ts` hands the game in
(`MAKEFUN_OUTPUT_DIR=out node main.ts`).
