# Soul of Hero

An offline, single-player, top-down pixel-art survival action RPG that runs in the browser.
You play an Adventurer on one island for a run of up to 336 real hours; the last 72 hours are Ragnarok.
Built with TypeScript, Vite, React (screens) and Canvas 2D (world, 640×360 scaled by whole numbers).

- Play: https://soul-of-hero.vercel.app
- QA build (F9 opens the QA sandbox): https://soul-of-hero-qa.vercel.app

## What is in this repository

| Path | Contents |
|---|---|
| `web/` | The game. The only code that ships. Vercel builds this folder. |
| `web/src/` | Game source: `game/` (rules, simulation, drawing), `ui/` (screens), `veyra05/` (the Veyra world), `visual/`, `fonts/` |
| `web/src/game/data/`, `web/src/game/veyra/data/` | Data files the game loads at build time (loot contract, Veyra map package) |
| `web/public/` | Shipped assets: sprites, item atlas, sounds |
| `web/i18n/vi/` | Vietnamese text. Rebuild the book with `python3 scripts/make-vi-book.py` |
| `web/scripts/` | Build helpers used by `vite.config.ts`, plus the text, font, sound and packaging tools |
| `web/tests/` | Vitest tests of the game rules; `tests/fixtures/` holds the save files they load |
| `docs/` | Design authority, not code: `bible.md` (the rules of the game), `OPERATIONS.md`, `atlas/` (research), `playtest/`, `THIRD_PARTY.md` |

Read `docs/README.md` before changing game rules.

## Commands

Run from `web/`:

```
npm ci
npm run dev               # development server
npm run build             # production build → web/dist
npm run typecheck         # game source
npm run typecheck:tests   # game source and tests
npm test                  # the whole test suite (long)
npx vitest run --testTimeout=120000 tests/<file>   # one test file
```

A playable ZIP for offline use: `npm run build`, then `python3 scripts/package-playable.py <output.zip>`.

## Controls

| Action | Input |
|---|---|
| Move | WASD or arrow keys |
| Aim | Mouse |
| Attack / use the held item | Left mouse button |
| Dodge-roll | Space |
| Interact | E |
| Pull or release a cart | F |
| Quickbar | 1–8 or mouse wheel |
| Inventory | I |
| Craft | C |
| Build | B |
| Research (at a table) | R |
| Map | M |
| Skills and knowledge | Tab |
| Journey ledger | J |
| Menu, save, settings | Esc |

## History

`main` was cleaned on 1 December 2026. The old Godot prototype, test evidence, browser scripts,
release ZIPs, old plans and audit tooling were removed from the tree. Everything is still in Git at commit
`7605dbee6730265f4305a30643b4d75675391275`; to bring a path back:

```
git checkout 7605dbee -- <path>
```
