import test from 'node:test';
import assert from 'node:assert/strict';
import { mulberry32 } from '../src/rng.js';
import { Track, STARTX, DIRS, latticePath, validFree, smooth } from '../src/racing/track.js';

const SIZES = [[30, 24], [45, 32], [57, 39], [80, 50]];

/** Nodes of the finish zone: inside, past the finish column, near the finish row. */
function finishNodes(t) {
  const out = [];
  for (let x = 0; x <= t.W; x++) {
    for (let y = 0; y <= t.H; y++) {
      if (t.isInside(x, y) && x >= t.fin && Math.abs(y - t.finY) < 8) out.push([x, y]);
    }
  }
  return out;
}

function assertUsable(t, label) {
  assert.ok(t.startNodes.length >= 3, `${label}: room for 3 cars on the start line`);
  for (const [x, y] of t.startNodes) {
    assert.equal(x, STARTX, label);
    assert.ok(t.isInside(x, y), `${label}: start node inside`);
    assert.ok(t.distAt(x, y) < 9999, `${label}: start node (${x},${y}) can reach the finish`);
  }
  const fin = finishNodes(t);
  assert.ok(fin.length > 0, `${label}: finish zone exists`);
  for (const [x, y] of fin) assert.equal(t.distAt(x, y), 0, label);
  assert.ok(t.cl[0][0] <= 2 && t.cl[t.cl.length - 1][0] >= t.W - 2, `${label}: runs edge to edge`);
}

test('free-form tracks are valid for many seeds and sheet sizes', () => {
  let freeform = 0;
  for (const [W, H] of SIZES) {
    for (let seed = 0; seed < 12; seed++) {
      const t = new Track(mulberry32(seed * 31 + W), W, H);
      assertUsable(t, `${t.kind} ${W}x${H} seed ${seed}`);
      if (t.kind === 'freeform') freeform++;
    }
  }
  assert.ok(freeform >= 40, `free-form is the usual generator (got ${freeform} of 48)`);
});

test('the serpentine fallback is valid for single-lane and multi-lane sheets', () => {
  const sizes = [[30, 24], [40, 40], [50, 60], [70, 30], [100, 24], [31, 38]];
  for (const [W, H] of sizes) {
    for (let seed = 0; seed < 4; seed++) {
      const t = new Track(mulberry32(seed + 5), W, H, { kind: 'serpentine' });
      assert.equal(t.kind, 'serpentine');
      assertUsable(t, `serpentine ${W}x${H} seed ${seed}`);
    }
  }
});

test('both generators are reachable', () => {
  const kinds = new Set();
  for (let seed = 0; seed < 6; seed++) kinds.add(new Track(mulberry32(seed), 57, 39).kind);
  kinds.add(new Track(mulberry32(1), 57, 39, { kind: 'serpentine' }).kind);
  assert.deepEqual([...kinds].sort(), ['freeform', 'serpentine']);
});

test('the same seed gives the same track', () => {
  const a = new Track(mulberry32(7), 57, 39), b = new Track(mulberry32(7), 57, 39);
  assert.equal(a.kind, b.kind);
  assert.deepEqual(a.cl, b.cl);
  assert.deepEqual(a.startNodes, b.startNodes);
  assert.notDeepEqual(a.cl, new Track(mulberry32(8), 57, 39).cl);
});

test('distAt is a breadth-first distance: neighbouring nodes differ by at most 1', () => {
  const t = new Track(mulberry32(3), 57, 39);
  let reachable = 0;
  for (let x = 0; x <= t.W; x++) {
    for (let y = 0; y <= t.H; y++) {
      if (!t.isInside(x, y)) {
        assert.equal(t.distAt(x, y), 9999);
        continue;
      }
      const d = t.distAt(x, y);
      if (d >= 9999) continue; // a pocket of track that cannot reach the finish
      reachable++;
      for (const [dx, dy] of DIRS) {
        if (t.isInside(x + dx, y + dy)) assert.ok(Math.abs(t.distAt(x + dx, y + dy) - d) <= 1);
      }
    }
  }
  assert.ok(reachable > 200);
});

test('isInside and distAt are safe outside the sheet', () => {
  const t = new Track(mulberry32(1), 40, 30);
  for (const [x, y] of [[-1, 5], [5, -1], [41, 5], [5, 31], [-100, 100]]) {
    assert.equal(t.isInside(x, y), false);
    assert.equal(t.distAt(x, y), 9999);
  }
});

test('start and finish lines span the track at their columns', () => {
  const t = new Track(mulberry32(2), 57, 39);
  for (const [line, col] of [[t.startLine, STARTX], [t.finishLine, t.fin]]) {
    assert.equal(line[0], col);
    assert.equal(line[2], col);
    assert.ok(line[3] - line[1] > 3, 'a line a few cells long');
    assert.ok(line[1] >= 0 && line[3] <= t.H);
  }
});

test('headingAt is a direction index 0-7 along the track', () => {
  const t = new Track(mulberry32(4), 57, 39);
  for (const [x, y] of t.startNodes) {
    const d = t.headingAt([x, y]);
    assert.ok(Number.isInteger(d) && d >= 0 && d < 8);
    assert.ok(d === 0 || d === 1 || d === 7, 'the track starts out heading east');
  }
});

test('lattice paths cross the lattice without revisiting a node', () => {
  for (let seed = 0; seed < 30; seed++) {
    const p = latticePath(mulberry32(seed), 5, 4);
    if (!p) continue;
    assert.equal(p[0][0], 0);
    assert.equal(p[p.length - 1][0], 4);
    assert.equal(new Set(p.map((n) => n.join())).size, p.length);
    for (let i = 1; i < p.length; i++) {
      assert.equal(Math.abs(p[i][0] - p[i - 1][0]) + Math.abs(p[i][1] - p[i - 1][1]), 1);
    }
  }
});

test('validFree rejects a line that leaves the sheet and one that turns too tightly', () => {
  const straight = Array.from({ length: 200 }, (_, i) => [1.5 + i * 0.25, 20]);
  assert.equal(validFree(straight, 57, 39), true);
  assert.equal(validFree(straight.map(([x, y]) => [x, y - 18]), 57, 39), false); // too near the top
  const tight = straight.map(([x], i) => [x, 20 + (i > 80 && i < 120 ? Math.sin((i - 80) / 40 * Math.PI) * 2 : 0)]);
  assert.equal(validFree(tight, 57, 39), false); // a 2-cell bump over 10 cells: radius < 4.4
});

test('smooth is a clamped smoothstep', () => {
  assert.equal(smooth(-1), 0);
  assert.equal(smooth(2), 1);
  assert.equal(smooth(0.5), 0.5);
});
