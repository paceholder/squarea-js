# AGENTS.md

This file provides guidance to AI coding agents when working with code in this repository.

## What this is

Squarea: four games (Plaid Duel, Plaid Racing, Area Duel, Times Trainer) as a static site of plain ES modules. There is **no build step and no bundler**; GitHub Pages serves the repo root. The only dependency is `puppeteer-core` (dev, screenshots only). `README.md` documents the game rules and user-facing features.

## Commands

```
python3 serve.py          # serve on :8000 (or next free port) and open the browser; `npm run serve` is the same
npm test                  # node --test over tests/ (Node 22+)
node --test tests/area-rules.test.js                       # one test file
node --test --test-name-pattern="substring" tests/x.test.js  # one test by name
npm run screenshots       # regenerates docs/screenshots/ via headless Chrome (needs npm install; CHROME_PATH optional)
```

Browsers won't load modules from `file://`, so always use a server. Tabs can be linked with `#duel`, `#racing`, `#area`. There is no linter or formatter. CI (`.github/workflows/test.yml`) only runs `npm test`.

## Architecture

- `index.html` is the shell; `src/main.js` builds a tab and panel per game from the `GAMES` array, lazy-loads each game with dynamic `import()`, and owns the rules/help dialog and the language button.
- **Game module contract:** each `src/<game>/index.js` exports `mount(container)` returning `{ activate, deactivate }`, plus `help` (`{ title, html }`). The shell calls `deactivate()` when the tab is hidden; a game must then cancel its timers and ignore the keyboard. Games are exposed as `window.squarea.games` (used by `scripts/screenshots.mjs`). A game with `fill: true` in `GAMES` gets a definite panel height rather than sizing to its content.
- **Logic/UI split:** each game keeps pure logic with no DOM access (`rules.js`, `ai.js`/`bot.js`, `track.js`, `stats.js`, `heat.js`, `label.js`) separate from `ui.js`, which does all DOM/canvas work. Only the pure modules are tested, so keep new logic out of `ui.js` if it needs tests.
- **Determinism:** randomness goes through the seedable `src/rng.js` so tests (and computer players) are reproducible. Don't use `Math.random` in logic modules.
- Per-product answer statistics (right/wrong counts and times) live in one `localStorage` record, written by `src/area/stats.js`, keyed by ordered product (`7x8` and `8x7` are separate; the old unordered `squarea.area.stats` record is converted once). `src/area/heat.js` places a record's strength and age on the one colour line of the heat map. Area Duel and the trainer **must use `sharedStats()`**, not `new Stats()`: every save writes the whole record, so separate copies overwrite each other. Trainer times are stored apart from Area Duel turn times (`dt`/`dn` vs `t`/`n`, `record(..., drill=true)`) because typed answers are timed on a much shorter scale; `slowness()` is the worse of the two.
- `src/heatview.js` (+ `heatstrings.js`) renders the heat-map table for both games; its CSS classes are `heat-*`.

## i18n (EN/RU/DE)

- `src/i18n.js` reads the language from `localStorage` **once at module load**; the language `<select>` in `index.html` saves it and does `location.reload()`. Never switch at runtime.
- Each game has `strings.js` and `help.js` with `en`, `ru` and `de` objects, exports the current one via `pick({ en, ru, de })`, and also exports all of them as `translations` for tests. `heatstrings.js` holds the heat-map page text shared by Area Duel and the trainer. Strings use `{name}` placeholders (`fmt()` in `i18n.js`); use `plural(n, forms)` for counts (2 forms for English and German, 3 for Russian) and `decimal(x)` for numbers shown to the user (comma in RU/DE).
- Any user-visible text change needs all three languages; `tests/translations.test.js` fails if keys, placeholders or help-page structure differ. A new language also needs adding to `LANGS`, the `UI`/`GAMES` titles in `src/main.js` and the `<select>` in `index.html`. `tests/help.test.js` and `tests/i18n.test.js` rely on the default language being `en` in Node (no `localStorage`).

## Git

- Never add `Co-Authored-By` (or any other attribution trailer) to commit messages, whatever tool defaults say.
