import test from 'node:test';
import assert from 'node:assert/strict';
import { Game } from '../src/area/rules.js';
import { planBotMove, LEVELS } from '../src/area/bot.js';
import { mulberry32, choice } from '../src/rng.js';

function newGame(mode, { maxn = 10, W = 22, H = 15, seed = 1 } = {}) {
  const g = new Game({ rng: mulberry32(seed) });
  g.newGame({ mode, maxn, W, H, level: 'medium' });
  return g;
}

/** A scripted human: a random legal, correct rectangle. */
function humanMove(g, rng) {
  const [x, y, w, h] = choice(rng, g.options(g.target, g.turn));
  const p = g.turn;
  const cs = [[x, y, x + w, y + h], [x + w, y, x, y + h], [x, y + h, x + w, y], [x + w, y + h, x, y]];
  const [ax, ay, ox, oy] = cs.find((c) => g.validStart(c[0], c[1], p));
  g.setWalk([ax, ay], [ox, oy]);
  return g.submit();
}

/** Play the computer's turn from its plan, like the UI does (anchor, walk across, walk up/down, submit). */
function botMove(g, rng, level) {
  const plan = planBotMove(g, rng, level);
  assert.ok(plan, 'a computer with room has a plan');
  g.setWalk(plan.anchor, plan.anchor);
  g.setHead(plan.steps[0]);
  g.setHead(plan.steps[1]);
  return { plan, result: g.submit() };
}

function playGame(mode, level, seed, size = {}) {
  const rng = mulberry32(seed * 31 + 7);
  const g = newGame(mode, { seed, ...size });
  g.level = level;
  for (let i = 0; i < 500 && !g.over; i++) {
    if (g.humanTurn) {
      assert.equal(humanMove(g, rng).status, 'played');
    } else {
      const { result } = botMove(g, rng, level);
      assert.equal(result.status, 'played', 'a computer move is never rejected');
    }
  }
  assert.equal(g.over, true, `${mode}/${level} terminates`);
  return g;
}

test('levels get stronger: more blocking, fewer slips', () => {
  const { easy, medium, hard } = LEVELS;
  assert.ok(easy.err > medium.err && medium.err > hard.err);
  assert.ok(easy.block < medium.block && medium.block < hard.block);
  assert.ok(easy.noise > medium.noise && medium.noise > hard.noise);
});

test('a computer with nowhere to play has no plan', () => {
  const g = newGame('hc', { W: 12, H: 9 });
  for (let y = 0; y < g.H; y++) for (let x = 0; x < g.W; x++) if (x >= 4 || y >= 4) g.own.set(g.cellKey(x, y), 0);
  g.turn = 1;
  g.target = 6; g.pair = [2, 3];
  assert.equal(planBotMove(g, mulberry32(1), 'hard'), null);
});

test('correct plans are legal placements of the asked area, walkable from a valid start corner', () => {
  const rng = mulberry32(21);
  const perfect = { err: 0, block: 3, near: 0.15, noise: 2 };
  for (const mode of ['hc', 'hcc']) {
    const g = newGame(mode, { seed: 3 });
    for (let i = 0; i < 20 && !g.over; i++) {
      if (g.humanTurn) { humanMove(g, rng); continue; }
      const plan = planBotMove(g, rng, perfect);
      assert.equal(plan.wrong, false);
      const { x, y, w, h } = plan.rect;
      assert.equal(w * h, g.target);
      assert.ok(g.options(g.target, g.turn).some((o) => o.join() === [x, y, w, h].join()), 'one of the offered options');
      assert.ok(g.validStart(plan.anchor[0], plan.anchor[1], g.turn), 'starts on a valid node');
      // the walk goes across, then up/down, and encloses exactly the rectangle
      g.setWalk(plan.anchor, plan.steps[1]);
      assert.deepEqual(g.walkRect(), plan.rect);
      assert.equal(plan.steps[0][1], plan.anchor[1], 'first leg is horizontal');
      assert.equal(plan.steps[1][0], plan.steps[0][0], 'second leg is vertical');
      g.cancelWalk();
      botMove(g, rng, perfect);
    }
  }
});

test('deliberate wrong answers only happen when err > 0, and are still legal rectangles', () => {
  const rng = mulberry32(5);
  const g = newGame('hc', { seed: 2 });
  humanMove(g, rng); // now the computer is on turn
  const never = { err: 0, block: 0, near: 0, noise: 1 };
  const always = { err: 1, block: 0, near: 0, noise: 1 };
  for (let i = 0; i < 60; i++) assert.equal(planBotMove(g, rng, never).wrong, false);
  let wrong = 0;
  for (let i = 0; i < 60; i++) {
    const plan = planBotMove(g, rng, always);
    if (!plan.wrong) continue;
    wrong++;
    const { x, y, w, h } = plan.rect;
    assert.notEqual(w * h, g.target);
    assert.ok(g.free(x, y, w, h) && g.adjacent(x, y, w, h, g.turn));
    assert.ok(w >= 2 && h >= 2 && w <= g.maxn && h <= g.maxn);
  }
  // Early on the computer's territory is tiny, so the 80 random tries often find no touching slip
  // and it plays correctly instead (as in the desktop game): slips are frequent, not certain.
  assert.ok(wrong >= 20, `slips are frequent when err = 1 (got ${wrong}/60)`);
});

test('slips respect the table limit, so a computer is never stuck by its own mistake', () => {
  // regression: sides of 6 on the "up to 5" table would be rejected and stall the game
  const g = newGame('hc', { maxn: 5, seed: 6 });
  const rng = mulberry32(6);
  humanMove(g, rng);
  const always = { err: 1, block: 0, near: 0, noise: 1 };
  for (let i = 0; i < 150; i++) {
    const plan = planBotMove(g, rng, always);
    g.setWalk(plan.anchor, plan.steps[1]);
    assert.equal(g.walkProblem(), null, `plan ${JSON.stringify(plan.rect)} is submittable`);
    g.cancelWalk();
  }
});

test('full games with computers finish for every computer mode and level (scripted humans)', () => {
  for (const mode of ['hc', 'hhc', 'hcc']) {
    for (const level of ['easy', 'medium', 'hard']) {
      const g = playGame(mode, level, 4, { W: 20, H: 13 });
      assert.equal(g.counts().length, mode === 'hc' ? 2 : 3);
    }
  }
});

test('the table limit 5 also plays through to the end', () => {
  const g = playGame('hcc', 'hard', 8, { maxn: 5, W: 18, H: 12 });
  assert.ok(g.rects.every((r) => Math.max(r.w, r.h) <= 5));
});

test('hard takes a larger share of the board than easy against the same scripted human', () => {
  const share = (level) => {
    let bot = 0;
    let all = 0;
    for (let seed = 1; seed <= 6; seed++) {
      const g = playGame('hc', level, seed, { W: 22, H: 14 });
      const c = g.counts();
      bot += c[1];
      all += c[0] + c[1];
    }
    return bot / all;
  };
  const easy = share('easy');
  const hard = share('hard');
  assert.ok(hard > easy + 0.05, `hard ${hard.toFixed(2)} vs easy ${easy.toFixed(2)}`);
});
