# 🥐 Crumb & Cog — The Midnight Bakery

![make.fun contest](https://make.fun/badge/best-roguelike-deckbuilder-game-20261212-1600.svg)
![rank](https://make.fun/badge/best-roguelike-deckbuilder-game-20261212-1600/feifei123111/crumb-and-cog-midnight-bakery/rank.svg)
![reward](https://make.fun/badge/best-roguelike-deckbuilder-game-20261212-1600/feifei123111/crumb-and-cog-midnight-bakery/reward.svg)

A roguelike deckbuilder built for the
[make.fun best roguelike deckbuilder game](https://make.fun/bounty/best-roguelike-deckbuilder-game-20261212-1600)
contest.

At midnight the ovens woke up hungry. The pastries have gone rogue, the
shelves are barricaded, and **M.A.R.Z.I.P.A.N.**, the Clockwork Pâtissier,
is piping an army. You are the night baker. Your recipe deck is your only
weapon.

## How to play

Serve the `game/` folder with any static HTTP server and open it in a
desktop browser — no build step, no network requests, no dependencies:

```sh
python3 -m http.server --directory game 8080
# then open http://localhost:8080
```

- 🗺️ **Pick a route** up 15 floors of branching rooms: battles, elites 👑,
  shops 🛒, rests 🛏️, mysteries ❓, a treasure vault 🎁, and the boss 🤖.
- 🔥 **Spend Heat** (energy) to play recipe cards from your hand. Attacks
  ask you to click a target; the bubble above each enemy is its **intent**,
  with exact damage numbers, so every turn is a planning puzzle.
- 🧁 **Frosting** is your block — it melts each turn unless you are Glazed.
  🍞 **Proof** adds damage to every hit, so multi-hit cards scale wildly.
  🍯 Sticky, 💧 Soggy, 🔥 Burnt, 🌵 Spiky, 🍬 Sugar and ♨️ Warm round out
  the status kitchen.
- 🃏 Draft 1 of 3 cards after every fight from **34 recipes** with real
  synergies (Burnt detonation, Proof flurries, Frosting cannons), collect
  **15 relics** and **8 potions**, upgrade cards at rest sites, and thin
  your deck at the shop.
- Keyboard: `1`–`9` select a card, `E` end turn, `Esc` cancel, `D` view deck.
  Runs autosave between rooms; every run is seeded and replayable.

## Source layout

| File | Job |
| --- | --- |
| `game/index.html` | The page shell |
| `game/style.css` | The midnight-bakery look |
| `game/js/rng.js` | Seedable random numbers |
| `game/js/data-cards.js` | All 34 recipe cards and status definitions |
| `game/js/data-enemies.js` | Rogue pastries, elites, the boss, encounter tables |
| `game/js/data-items.js` | Relics, potions and mystery events |
| `game/js/mapgen.js` | The branching 15-floor route |
| `game/js/engine.js` | Pure game rules (no DOM — simulatable headlessly) |
| `game/js/render.js` | Draws every screen as HTML |
| `game/js/audio.js` | Synthesized kitchen sounds, no audio files |
| `game/js/main.js` | State, input, floaters, staged screenshot scenes |
| `main.ts` | Hands the game in: copies `game/` + `screenshots/`, writes `dossier.json` |

Staged scenes for screenshots: `?scene=combat|map|reward|boss&seed=7`.

## License

MIT — see [LICENSE](LICENSE).
