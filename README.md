# Emberfall Sigils

[![make.fun · best-roguelike-deckbuilder-game-20261212-1600](https://make.fun/badge/best-roguelike-deckbuilder-game-20261212-1600.svg)](https://make.fun/bounty/best-roguelike-deckbuilder-game-20261212-1600?utm_source=github&utm_medium=readme&utm_campaign=best-roguelike-deckbuilder-game-20261212-1600)
[![rank](https://make.fun/badge/best-roguelike-deckbuilder-game-20261212-1600/Tuapaaas/best-roguelike-deckbuilder-game-20261212-1600/rank.svg)](https://make.fun/bounty/best-roguelike-deckbuilder-game-20261212-1600/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-roguelike-deckbuilder-game-20261212-1600)
[![reward](https://make.fun/badge/best-roguelike-deckbuilder-game-20261212-1600/Tuapaaas/best-roguelike-deckbuilder-game-20261212-1600/reward.svg)](https://make.fun/bounty/best-roguelike-deckbuilder-game-20261212-1600?utm_source=github&utm_medium=readme&utm_campaign=best-roguelike-deckbuilder-game-20261212-1600)

A complete roguelike deckbuilder in the browser. You are the Sigil-Keeper,
climbing a burning tower floor by floor. Draft sigil cards after every
battle, choose your route through a branching map of battles, elites, rest
sites, shops and strange events, hoard relics — and bring down the Pyre
Colossus at the top.

## How to play

- **Map:** click a glowing room to travel there. Battles earn gold and a
  choice of 1 of 3 new cards; elites also drop a relic. Rest sites heal or
  upgrade a card; shops sell cards, relics, healing and card removal.
- **Combat:** you have 3 Energy per turn and draw 5 cards. Click a card,
  then click an enemy to target it (skills and powers play immediately).
  Enemy intents above each foe show exactly what they will do next —
  attack, defend, buff, debuff or summon. Press **End Turn** when done.
- **Keyboard:** `1`–`9` select/play cards, `E` or `Space` ends the turn,
  `D` views your deck, `M` views the map, `Esc` closes overlays.
- **Statuses:** Burn deals damage every turn, Block absorbs hits and
  expires, Weak/Vulnerable bend attack damage, Strength and Regen scale
  you up, Thorns punish attackers.

## Features

- 36 collectible cards across three archetypes — **Burn** (apply, double
  and detonate), **Block** (turtle, then Shield Bash) and **Cycle**
  (discard for energy and draws) — plus Strength scaling and upgraded (+)
  versions of every card.
- 12 original foes with readable intent patterns, 2 elites and a boss
  with summons and an enrage phase, all drawn as layered SVG art.
- 12 relics with real passive effects, a shop, rest sites, choice events,
  gold economy, run stats, victory/defeat screens.
- Seeded runs: add `?seed=1234` to replay the same tower. Deterministic
  screenshot scenes via `?shot=start|combat|map|boss&seed=7`.
- Synthesized WebAudio sound effects (no audio files), rising ember
  particles, floating damage numbers. Zero network requests, zero
  dependencies — plain HTML/CSS/JS modules under `game/`.

## Run it

Serve the `game/` folder with any static server and open it in Chrome:

```sh
python3 -m http.server 8000 --directory game
# then visit http://localhost:8000/
```

The make.fun entry point is `main.ts` at the repository root: it copies
`game/` and `screenshots/` to `MAKEFUN_OUTPUT_DIR` (or `/output`) and
writes `dossier.json` with the kit's `buildDossier`.

```sh
MAKEFUN_OUTPUT_DIR=/tmp/out node main.ts
```
