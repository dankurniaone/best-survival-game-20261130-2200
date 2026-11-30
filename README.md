# Emberfall Vale

![make.fun badge](https://make.fun/badge/best-survival-game-20261130-2200.svg)
![rank](https://make.fun/badge/best-survival-game-20261130-2200/dankurniaone/best-survival-game-20261130-2200/rank.svg)
![reward](https://make.fun/badge/best-survival-game-20261130-2200/dankurniaone/best-survival-game-20261130-2200/reward.svg)

[Play the bounty: Make the best survival game](https://make.fun/bounty/best-survival-game-20261130-2200)

**Emberfall Vale** is an original 2D survival game that runs offline in a desktop browser from static files. You are Wren, a wayfarer caught in the vale when the embers fell. Gather, craft, keep the fire lit, and survive three days and three nights.

## How to play

Serve `game/` with any static server and open `game/index.html` in desktop Chrome. No build step, no network requests, no assets — every sound is synthesized live with WebAudio.

| Input | Action |
| --- | --- |
| WASD / arrows | Move |
| Mouse | Aim |
| Click | Chop, mine, pick — or attack with your tool |
| E | Gather from a bush (also done by clicking it) |
| C | Open / close the crafting panel |
| 1–5 | Craft from the hotbar (campfire, torch, spear, bandage, roast meat) |
| Q | Eat berries or roast meat |
| Space | Dodge-roll (costs stamina, dodges a bite) |
| Shift | Sprint (drains stamina) |
| P / Esc | Pause |
| R | Restart after the end |
| M | Mute |

## The systems

- **Day and night** — a full day runs about three minutes. Dusk turns the vale amber, night turns it dark, and dawn chimes the next day in. What is safe changes with the light.
- **Health, hunger, stamina, warmth** — hunger always drains; at night warmth drains unless you stand by a fire or carry a lit torch. Empty hunger or warmth eats your health.
- **Gathering** — chop pines for wood, crack rocks for stone, pick berry bushes, hunt rabbits for meat. Every resource is gathered by hand, in the world, with visible hits.
- **Crafting** — a campfire (wood + stone) gives light, warmth and a place to cook; an ember torch (wood + fiber) carries light into the dark; an ash spear (wood + stone) doubles your reach against wolves; a moss bandage (fiber + berries) binds wounds; roast meat (raw meat + campfire) feeds you properly. Every recipe spends one resource to save another.
- **Threats** — ember wolves hunt after dark and circle a campfire instead of charging through it. Rabbits flee. Hunger and cold are threats too.
- **Weather** — clear skies, rain, drifting fog and wind-blown embers move over the vale and change what you can see.
- **Win and lose** — survive three dawns to walk out of the vale; fall to wolves, hunger or cold and the vale keeps you.

## Structure

The game's own source is split into files with one clear job each, under `game/src/`:

- `config.js` — every tuning number in one place
- `random.js` — seeded random numbers and small math helpers
- `input.js` — keyboard and mouse, held keys and single-press edges
- `world.js` — terrain, trees, rocks, bushes, the pond, campfires, weather
- `player.js` — Wren: movement, dodge, swings, gathering, the four meters
- `creatures.js` — rabbits that flee, wolves that hunt, fireflies
- `crafting.js` — recipes, the inventory, the crafting panel's state
- `audio.js` — procedural WebAudio: chops, pickups, growls, fire, wind
- `render.js` — the canvas: vale, creatures, player, light and weather
- `hud.js` — the HUD, menus and screens, in the same painted art
- `shots.js` — deterministic screenshot scenes for the entry's images
- `main.js` — boot, the frame loop and the state machine

`main.ts` at the repository root hands the game in: it copies `game/` and `screenshots/` to `/output` and writes `/output/dossier.json` with `buildDossier` from `vendor/makefun-game.ts` (the kit's copy, unchanged).

## License

MIT — see [LICENSE](LICENSE).
