import test from 'node:test';
import assert from 'node:assert/strict';
import { fitLabel, labelText } from '../src/area/label.js';

const CELL = 32;
// a fake font: every character is 0.6 of the font size wide
const widthOf = (text) => (size) => text.length * 0.6 * size;
const opts = { maxSize: CELL * 0.6 };

test('the label reads w × h = area', () => {
  assert.equal(labelText(4, 5), '4 × 5 = 20');
  assert.equal(labelText(10, 10), '10 × 10 = 100');
});

test('a wide rectangle gets the label laid flat at the largest size', () => {
  const r = fitLabel(8 * CELL, 5 * CELL, widthOf(labelText(8, 5)), opts);
  assert.equal(r.vertical, false);
  assert.equal(r.size, opts.maxSize);
});

test('a narrow, tall rectangle gets the label turned to run along its height', () => {
  const text = labelText(2, 9);
  const r = fitLabel(2 * CELL, 9 * CELL, widthOf(text), opts);
  assert.equal(r.vertical, true);
  assert.ok(r.size >= 9);
});

test('a narrow, wide rectangle keeps the label flat', () => {
  const r = fitLabel(9 * CELL, 2 * CELL, widthOf(labelText(9, 2)), opts);
  assert.equal(r.vertical, false);
});

test('the label always fits inside the rectangle, in either orientation', () => {
  for (let w = 2; w <= 10; w++) {
    for (let h = 2; h <= 10; h++) {
      const text = labelText(w, h);
      const r = fitLabel(w * CELL, h * CELL, widthOf(text), opts);
      if (!r) continue;
      const textW = widthOf(text)(r.size), textH = r.size * 1.2;
      const [boxW, boxH] = r.vertical ? [textH, textW] : [textW, textH];
      assert.ok(boxW <= w * CELL + 1e-6 && boxH <= h * CELL + 1e-6, `${w}x${h}: ${boxW.toFixed(1)}x${boxH.toFixed(1)} in ${w * CELL}x${h * CELL}`);
      assert.ok(r.size <= opts.maxSize + 1e-9);
    }
  }
});

test('nothing is drawn when even the smallest size does not fit', () => {
  assert.equal(fitLabel(2 * 14, 2 * 14, widthOf(labelText(10, 10)), { maxSize: 14 * 0.6 }), null);
});

test('every rectangle of the real game sizes gets a label at the default square size', () => {
  let none = 0;
  for (let w = 2; w <= 10; w++) for (let h = 2; h <= 10; h++) if (!fitLabel(w * CELL, h * CELL, widthOf(labelText(w, h)), opts)) none++;
  assert.equal(none, 0);
});
