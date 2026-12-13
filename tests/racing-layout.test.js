import test from 'node:test';
import assert from 'node:assert/strict';
import { sheetLayout, CELL, M, MAX_W, MAX_H } from '../src/racing/layout.js';
import { MINW, MINH } from '../src/racing/rules.js';

test('a medium window keeps the 20 px squares and a sheet of about 52 x 31', () => {
  const { cell, W, H } = sheetLayout(1084, 653, MINW, MINH);
  assert.equal(cell, CELL);
  assert.equal(W, 52);
  assert.equal(H, 31);
});

test('on big screens the squares grow instead of the sheet', () => {
  for (const [cw, ch] of [[1850, 833], [2400, 1200], [3400, 1300]]) {
    const { cell, W, H } = sheetLayout(cw, ch, MINW, MINH);
    assert.ok(cell > CELL, `${cw}x${ch}: squares should grow`);
    assert.ok(H <= MAX_H, `${cw}x${ch}: sheet is not taller than ${MAX_H}`);
    if (cw / ch < 2.2) assert.ok(W <= MAX_W, `${cw}x${ch}: sheet is not wider than ${MAX_W}`);
    assert.ok(W * cell <= cw - 2 * M + 1e-6 && H * cell <= ch - 2 * M + 1e-6, `${cw}x${ch}: sheet fits the stage`);
    // the sheet really uses the stage: less than one square is left over in the limiting direction
    const spareW = cw - 2 * M - W * cell, spareH = ch - 2 * M - H * cell;
    assert.ok(Math.min(spareW, spareH) < cell, `${cw}x${ch}: no big empty margins`);
  }
});

test('the sheet is never smaller than the minimum, and never has fewer squares than fit at 20 px', () => {
  const small = sheetLayout(300, 400, MINW, MINH);
  assert.equal(small.W, MINW);
  assert.ok(small.H >= MINH);
  const { W, H } = sheetLayout(1000, 700, MINW, MINH);
  assert.equal(W, Math.floor((1000 - 2 * M) / CELL));
  assert.equal(H, Math.floor((700 - 2 * M) / CELL));
});

test('a hidden stage (size 0) gives the minimum sheet', () => {
  const { W, H, cell } = sheetLayout(0, 0, MINW, MINH);
  assert.deepEqual([W, H, cell], [MINW, MINH, CELL]);
});
