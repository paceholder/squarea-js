# Squarea

Paper-and-pencil games on a plaid sheet, in the browser. Four games, one page, no install:

- **Plaid Duel**: two dots walk along the grid lines and leave trails; whoever cannot move loses.
- **Plaid Racing**: inertia racing on a generated track, for 1–3 cars, with optional computer drivers.
- **Area Duel**: a multiplication game. Claim rectangles of exactly the area you are asked for and take
  room away from your opponents.
- **Times Trainer**: plain times-table drill (`7 × 8 = __`) that asks more often what you get wrong or answer
  slowly. It shares its statistics and heat map with Area Duel.

**Play online: <https://paceholder.github.io/squarea-js/>**

The **EN / RU / DE** selector in the top right corner switches the interface language between English,
Russian and German (the choice is remembered in this browser; English is the default).

Press **?** in the top right corner for the rules and controls of the current game. The same popup
opens by itself the first time you visit each game.

| Plaid Duel | Plaid Racing |
| --- | --- |
| ![Plaid Duel](docs/screenshots/duel.png) | ![Plaid Racing, three cars](docs/screenshots/racing.png) |

| Area Duel | Area Duel heat map |
| --- | --- |
| ![Area Duel](docs/screenshots/area.png) | ![Area Duel heat map of good and weak spots](docs/screenshots/area-heat.png) |

| Area Duel start menu | Plaid Racing start menu |
| --- | --- |
| ![Area Duel start menu](docs/screenshots/area-menu.png) | ![Plaid Racing start menu](docs/screenshots/racing-menu.png) |

![Times Trainer](docs/screenshots/trainer.png)

![Rules popup](docs/screenshots/help.png)

## Plaid Duel

A 20×20 field. Red and blue each place a start dot on a grid node, then take turns moving one step
along a grid line. Every visited node is blocked, so trails become walls. The first player who has no
free neighbour on their turn loses.

**Colour rule:** the top and left borders are red, the bottom and right borders are blue. You may walk
along the *other* colour's border but never touch your own. The top-right and bottom-left corners
touch both colours, so nobody can use them.

| Action | Input |
| --- | --- |
| Place a start dot or step | Click or tap a node (for a step: a neighbour of your dot) |
| Step | Arrow keys, or `W` `A` `S` `D`. A *Blue keys* switch selects `W` `A` `R` `S` for Colemak keyboards |
| Restart | **New game** |

With *Computer plays blue* on, you play red and both key sets work. With it off, two people share the
screen: red uses the arrow keys and blue uses the letter keys.

| Level | How the computer plays |
| --- | --- |
| Easy | A random step, avoiding steps that lead straight into a dead end when it can. |
| Medium | Looks at its own next step and picks the one that leaves it the most territory. |
| Hard | Alpha-beta search 4 plies deep with the same territory score. |

*Territory* is a Voronoi count: a breadth-first search from each dot finds the free nodes each player
reaches strictly first, and the score is the difference.

## Plaid Racing

Each turn you pick a new heading (straight on, or 45° to either side) and a new speed (one less, the
same, or one more, from 1 up to a top speed of 10), then the car moves that many cells in a straight
line. The circles on the track show every move you can make.

- Touch a wall and you crash: the car goes back onto the track at speed 1, and a red × marks the spot.
- A car may not move through or onto another car.
- The first car over the finish line wins.
- Pick 1 for a time trial, or 2 or 3 cars. Red is always a human; the other cars are human (share the
  screen) or computer, with Easy, Medium or Hard drivers that differ in how far they plan ahead, how
  fast they dare to go and how often they slip.
- Moves are made with the mouse or by touch. On a touch screen the first tap previews a move and the
  second tap plays it.

The track is generated for the size of the window, and a new one is made with **New track**.

## Area Duel

Made for practising the multiplication table. Two or three players start at the corners of the sheet.
Each turn the game names an area, say 24, and you claim a rectangle of exactly that area:

1. Tap one of the circles on your boundary. At the start your boundary is the two short lines at your
   corner.
2. Walk X steps along one side and then Y steps along the other: tap a node, or use the arrow keys,
   `W` `A` `S` `D` or the on-screen arrows. The rectangle you are drawing is X × Y squares.
3. Press **Done**. If X × Y is the area you were asked for, the squares become yours, with
   `4 × 5 = 20` written in the middle. If not, the turn passes.

A rectangle has to touch your territory with a full side, has to have both sides between 2 and the
chosen table limit (5, 7 or 10), and has to fit on free squares. So there is more than one way to make 24
(3 × 8, 4 × 6), but not 1 × 24 or 2 × 12 on the 10 table. Illegal walks are drawn grey and hatched, with the
reason next to the task. Rectangles take room away from the other players, and the player with the most
squares at the end wins. A player with no room left is skipped.

- **Modes:** human vs human, vs computer, vs human and computer, and vs two computers. Computers
  play at Easy, Medium or Hard.
- **Statistics:** every answer is saved per product in this browser (`localStorage`) and kept between
  visits. Products answered wrongly come up more often, and so do products that were rarely asked.
  The time a right answer takes is recorded too: products that are right but slow (about 19 s or more
  on average, walking included) come up a little more often and do not move forward on the heat map.
- **Heat map:** **My progress: heat map** in the menu, or **Heat map** during a game (the computer waits
  until you come back), shows the whole 10 × 10 multiplication table, with 7×8 and 8×7 kept apart (Area Duel asks only the area, so
  its answers count for both). Grey was never asked, and the other colours lie on
  one line around it: red ← yellow ← grey → light green → green → dark green. Right answers move a product towards
  dark green, wrong ones one colour back, down to yellow and red. Behind the greens is the product's *strength*, the
  days it should stay fresh (1, 3, 7, 14, 30, 60, 120): light green 1, green 3–7, dark green 14 or more. A right
  answer that is not slow adds a step once half the strength has passed (dark green needs a quick one). Once the
  strength has passed, a green slides back gradually, one colour at three times the strength; a break alone never
  makes a product yellow or red. The weakest products are listed
  above the table. The history is erased there with **Reset statistics**, which needs a second click to
  confirm. The data stays on your device and is not shared between browsers.

## Times Trainer

A big line shows a product, say `7 × 8 =`; type the answer and press Enter. A right answer moves straight on.
After a wrong answer, or **I don't know** (`Esc`), the right answer is shown until you press Enter.

- **Which questions:** the same weighting as in Area Duel: products answered wrongly and products asked
  rarely come up more often, and so do products you answer slowly (about 9 s or more on average, with 0.5 s
  allowed for each extra digit to type). When most products are green, the green ones answered fewer times
  are preferred, gradually more so as the map fills up, so that all catch up. Products overdue for a repeat come up
  more often too. 7×8 and 8×7 are separate questions, and after a miss the swapped one follows a few questions
  later. The same product is never asked twice in a row. **Tables up to** limits them to 5, 7 or 10.
- **Top strip:** right and wrong answers, the current streak, the average time of a right answer (all for
  this visit) and **Mastered**, how many products are green on the heat map.
- **Shared data:** answers are written to the same record as Area Duel's (`localStorage`,
  `squarea.stats.v2`), and **Heat map** shows the same table, so practice in one game shows in the other.
  Typed answers are timed on a shorter scale than Area Duel turns (which include walking the rectangle), so
  the trainer's times are kept in separate fields (`dt`/`dn`) of that record; a product is slow if it is slow in either.

## Run it locally

The games are plain ES modules with no build step, but browsers do not load modules from `file://`,
so serve the folder. The simplest way needs only Python 3:

```
python3 serve.py     # serves the folder and opens your browser
```

It uses port 8000, or the next free one (`python3 serve.py 9000` picks a different start). `npm run serve`
does the same, and any other static file server works too. A tab can be linked directly with `#duel`,
`#racing` or `#area`.

## Tests

The game logic (rules, computer players and track generation) has no DOM access and is covered by
Node's built-in test runner. There are no dependencies to install:

```
npm test             # Node 22 or newer
```

Everything is seeded (`src/rng.js`), so the tests are deterministic.

## Screenshots

`docs/screenshots/` is generated by driving the real pages in headless Chrome:

```
npm install
npm run screenshots  # set CHROME_PATH if Chrome is not in a usual place
```

## Deploying to GitHub Pages

The site is plain static files, so Pages can serve it straight from the repository. Switch it on once
under **Settings → Pages → Build and deployment → Source: Deploy from a branch**, then choose branch
`main` and folder `/ (root)`. The empty `.nojekyll` file stops GitHub from running Jekyll over it.

`.github/workflows/test.yml` runs the tests on every push and pull request.

## Layout

```
index.html           page shell: tabs, help button and dialog
.nojekyll            tells GitHub Pages not to run Jekyll
src/
  main.js            tab shell: lazy-loads games, pauses the hidden one, shows the help dialog
  rng.js             seedable random numbers
  i18n.js            interface language (EN/RU/DE), plural forms and number formatting
  style.css          plaid paper styling
  duel/              rules.js, ai.js, ui.js, strings.js, help.js, index.js
  racing/            track.js, layout.js, rules.js, ai.js, ui.js, strings.js, help.js, index.js
  area/              rules.js, bot.js, stats.js, heat.js, label.js, ui.js, strings.js, help.js, index.js
  trainer/           session.js, ui.js, strings.js, help.js, index.js
  heatview.js        heat-map table and legend, shared by Area Duel and the trainer (text: heatstrings.js)
tests/               node --test files for the logic modules
scripts/             screenshots.mjs
docs/screenshots/    images used above
serve.py             tiny local web server (Python 3, no dependencies)
```

Every `strings.js` and `help.js` holds an `en`, a `ru` and a `de` version and exports the current one
(`tests/translations.test.js` checks that all three have the same keys and placeholders).
Each game module exports `mount(container)`, which returns `{ activate, deactivate }`, and `help`, an
object `{ title, html }` for the help dialog. The shell calls `deactivate()` when the tab is hidden, so
a game cancels its timers and stops reacting to the keyboard. To add a game, put a module with that
contract in `src/<name>/` and add it to `GAMES` in `src/main.js`.

## Origin

The games began as desktop applications written in Python with PySide6.
