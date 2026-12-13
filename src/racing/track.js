// Plaid Racing: track generation. Pure logic, no DOM.
//
// A track is a smooth centreline from the left edge to the right edge of a W x H sheet, with
// two offset walls around it. Grid nodes between the walls are "inside"; a breadth-first
// search from the finish gives every inside node its distance to the finish.
import { randInt, uniform } from '../rng.js';

export const STEP = 0.25; // centreline sampling, in cells
export const STARTX = 2; // column of the start line
// The 8 headings, clockwise from east. A diagonal step counts as one cell.
export const DIRS = [[1, 0], [1, 1], [0, 1], [-1, 1], [-1, 0], [-1, -1], [0, -1], [1, -1]];

export function smooth(t) {
  t = Math.max(0, Math.min(1, t));
  return t * t * (3 - 2 * t);
}

export function dist(a, b) {
  return Math.hypot(a[0] - b[0], a[1] - b[1]);
}

const mod = (a, m) => ((a % m) + m) % m; // Python-style modulo (never negative)

function shuffle(rng, arr) {
  for (let i = arr.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }
}

/** Steer a point (max curvature 1/5) through waypoints; returns the path or null. */
export function drive(rng, W, H, wps, y0) {
  let x = 1.5, y = y0, th = 0;
  const out = [[x, y]];
  let i = 0;
  const kmax = 1 / 5;
  const gain = uniform(rng, 0.25, 0.6);
  for (let n = 0; n < 3000; n++) {
    if (x >= W - 1.5) return out;
    let kappa;
    if (x < 6.5 && i === 0) {
      kappa = 0; // leave the start line straight
    } else {
      while (i < wps.length - 1 && dist([x, y], wps[i]) < 4.5) i++;
      let err = Math.atan2(wps[i][1] - y, wps[i][0] - x) - th;
      err = mod(err + Math.PI, 2 * Math.PI) - Math.PI;
      kappa = Math.max(-kmax, Math.min(kmax, err * gain));
    }
    th += kappa * STEP;
    x += STEP * Math.cos(th);
    y += STEP * Math.sin(th);
    out.push([x, y]);
  }
  return null;
}

/** Random self-avoiding walk on a gc x gr lattice, column 0 -> last column. */
export function latticePath(rng, gc, gr) {
  const want = Math.max(gc, Math.trunc(gc * gr * uniform(rng, 0.75, 1.0)));
  const path = [[0, randInt(rng, 0, gr - 1)]];
  const seen = new Set([path[0].join(',')]);
  let budget = 3000;

  function dfs() {
    if (--budget < 0) return false;
    const [x, y] = path[path.length - 1];
    if (x === gc - 1 && path.length >= want) return true;
    const nb = [[x + 1, y], [x, y + 1], [x, y - 1], [x - 1, y]];
    shuffle(rng, nb);
    for (const n of nb) {
      const k = n.join(',');
      if (n[0] >= 0 && n[0] < gc && n[1] >= 0 && n[1] < gr && !seen.has(k)) {
        path.push(n);
        seen.add(k);
        if (dfs()) return true;
        path.pop();
        seen.delete(k);
      }
    }
    return false;
  }
  return dfs() ? path : null;
}

/** A free-form centreline is usable if it stays on the sheet, is not too tight and does not
 *  come back close to itself (the walls of two stretches must not touch). */
export function validFree(cl, W, H) {
  const n = cl.length;
  const y0 = cl[0][1], y1 = cl[n - 1][1];
  for (const [x, y] of cl) {
    if (!(x >= 1.4 && x <= W - 1.4 && y >= 4.2 && y <= H - 4.2)) return false;
    if (x < 4.6 && Math.abs(y - y0) > 1.2) return false;
    if (x > W - 4.6 && Math.abs(y - y1) > 1.6) return false;
  }
  const k = 8; // curvature radius from three points k samples apart
  for (let i = k; i < n - k; i += 3) {
    const a = cl[i - k], b = cl[i], c = cl[i + k];
    const area = Math.abs((b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0])) / 2;
    if (area > 1e-6 && (dist(a, b) * dist(b, c) * dist(a, c)) / (4 * area) < 4.4) return false;
  }
  const sp = cl.filter((_, i) => i % 3 === 0);
  const gap = Math.trunc(14 / (STEP * 3));
  for (let i = 0; i < sp.length; i++) {
    for (let j = i + gap; j < sp.length; j++) {
      if (dist(sp[i], sp[j]) < 8.5) return false;
    }
  }
  return true;
}

/** Even-odd point-in-polygon, same fill rule as Qt's default path. */
function pointInPolygon(px, py, xs, ys) {
  let inside = false;
  for (let i = 0, j = xs.length - 1; i < xs.length; j = i++) {
    if ((ys[i] > py) !== (ys[j] > py) &&
        px < ((xs[j] - xs[i]) * (py - ys[i])) / (ys[j] - ys[i]) + xs[i]) {
      inside = !inside;
    }
  }
  return inside;
}

export class Track {
  /**
   * @param rng  function returning floats in [0, 1)
   * @param W,H  sheet size in cells
   * @param opts {kind: 'serpentine'} skips the free-form generator (used by tests)
   */
  constructor(rng, W, H, opts = {}) {
    this.W = W;
    this.H = H;
    const gc = Math.ceil((W - 20) / 10) + 1;
    const gr = Math.max(1, Math.ceil((H - 16) / 12) + 1);
    let res = null;
    this.kind = 'serpentine';
    if (gc >= 2 && opts.kind !== 'serpentine') {
      res = this.freeform(rng, gc, gr);
      this.kind = 'freeform';
    }
    if (res === null) {
      res = this.serpentine(rng);
      this.kind = 'serpentine';
    }
    const [cl, startY, finY] = res;
    this.startY = startY;
    this.finY = finY;
    this.fin = W - 2; // column of the finish line

    // arc length along the centreline
    const s = [0];
    for (let i = 1; i < cl.length; i++) s.push(s[i - 1] + dist(cl[i], cl[i - 1]));
    const total = s[s.length - 1];
    // the width wanders smoothly, and is fixed near the start and the finish
    const a1 = uniform(rng, 9, 16), a2 = uniform(rng, 5, 9);
    const p1 = uniform(rng, 0, 6.28), p2 = uniform(rng, 0, 6.28);
    const left = [], right = [], tang = [];
    for (let i = 0; i < cl.length; i++) {
      const [x, y] = cl[i];
      const wd = Math.max(1, Math.min(10, i, cl.length - 1 - i));
      const j0 = Math.max(0, i - wd), j1 = Math.min(cl.length - 1, i + wd);
      let dx = cl[j1][0] - cl[j0][0], dy = cl[j1][1] - cl[j0][1];
      const n = Math.hypot(dx, dy);
      dx /= n;
      dy /= n;
      tang.push(Math.atan2(dy, dx));
      let w = 5.1 + 1.9 * (0.65 * Math.sin(s[i] / a1 + p1) + 0.35 * Math.sin(s[i] / a2 + p2));
      const k = Math.max(smooth((12 - s[i]) / 12), smooth((12 - (total - s[i])) / 12));
      w = w * (1 - k) + 5.6 * k;
      const h = w / 2;
      left.push([x - dy * h, y + dx * h]);
      right.push([x + dy * h, y - dx * h]);
    }
    this.cl = cl;
    this.left = left;
    this.right = right;
    this.tang = tang;

    // the track polygon: left wall forwards, right wall backwards
    const poly = left.concat(right.slice().reverse());
    this.polyX = Float64Array.from(poly, (p) => p[0]);
    this.polyY = Float64Array.from(poly, (p) => p[1]);
    const minX = Math.min(...this.polyX), maxX = Math.max(...this.polyX);
    const minY = Math.min(...this.polyY), maxY = Math.max(...this.polyY);

    // inside[x * (H + 1) + y] = 1 for grid nodes between the walls
    this.inside = new Uint8Array((W + 1) * (H + 1));
    for (let x = 0; x <= W; x++) {
      for (let y = 0; y <= H; y++) {
        if (x >= minX && x <= maxX && y >= minY && y <= maxY &&
            pointInPolygon(x, y, this.polyX, this.polyY)) {
          this.inside[x * (H + 1) + y] = 1;
        }
      }
    }

    // BFS distance (in 8-neighbour moves) from every inside node to the finish; -1 = unreachable
    this.distGrid = new Int32Array((W + 1) * (H + 1)).fill(-1);
    const queue = [];
    for (let x = 0; x <= W; x++) {
      for (let y = 0; y <= H; y++) {
        if (this.isInside(x, y) && x >= this.fin && Math.abs(y - finY) < 8) {
          this.distGrid[x * (H + 1) + y] = 0;
          queue.push([x, y]);
        }
      }
    }
    for (let qi = 0; qi < queue.length; qi++) {
      const [ux, uy] = queue[qi];
      const du = this.distGrid[ux * (H + 1) + uy];
      for (const [dx, dy] of DIRS) {
        const vx = ux + dx, vy = uy + dy;
        if (this.isInside(vx, vy) && this.distGrid[vx * (H + 1) + vy] < 0) {
          this.distGrid[vx * (H + 1) + vy] = du + 1;
          queue.push([vx, vy]);
        }
      }
    }

    this.startNodes = [];
    for (let y = 0; y <= H; y++) {
      if (this.isInside(STARTX, y) && Math.abs(y - startY) < 8) this.startNodes.push([STARTX, y]);
    }
    this.startLine = this.colExtent(STARTX, startY - 8, startY + 8);
    this.finishLine = this.colExtent(this.fin, finY - 8, finY + 8);
  }

  /** Is the grid node (x, y) between the walls? */
  isInside(x, y) {
    return x >= 0 && x <= this.W && y >= 0 && y <= this.H &&
      this.inside[x * (this.H + 1) + y] === 1;
  }

  /** Moves needed from node (x, y) to the finish (9999 when the node is off the track). */
  distAt(x, y) {
    if (x < 0 || x > this.W || y < 0 || y > this.H) return 9999;
    const d = this.distGrid[x * (this.H + 1) + y];
    return d < 0 ? 9999 : d;
  }

  freeform(rng, gc, gr) {
    const { W, H } = this;
    const xs = Array.from({ length: gc }, (_, i) => 10 + (i * (W - 20)) / (gc - 1));
    const ys = gr === 1 ? [H / 2] : Array.from({ length: gr }, (_, j) => 8 + (j * (H - 16)) / (gr - 1));
    const jx = 2.0, jy = gr === 1 ? 5.0 : 2.0;
    for (let attempt = 0; attempt < 300; attempt++) {
      const path = latticePath(rng, gc, gr);
      if (!path) continue;
      const wps = path.map(([i, j]) => [xs[i] + uniform(rng, -jx, jx), ys[j] + uniform(rng, -jy, jy)]);
      const y0 = wps[0][1];
      const y1 = wps[wps.length - 1][1];
      wps.push([W - 4, y1], [W + 20, y1]);
      const cl = drive(rng, W, H, wps, y0);
      if (cl && cl.length * STEP >= 0.05 * W * H && validFree(cl, W, H)) {
        return [cl, cl[0][1], cl[cl.length - 1][1]];
      }
    }
    return null;
  }

  serpentine(rng) {
    const { W, H } = this;
    // odd number of lanes so we start on the left and end on the right
    const km = Math.floor((H - 12) / 13) + 1;
    let k = Math.max(1, km % 2 === 1 ? km : km - 1);
    let R = 0, g = 0;
    if (k > 1) {
      g = (H - 12) / (k - 1);
      R = g / 2;
      if (W < 2 * R + 18) k = 1;
    }
    let ys;
    if (k === 1) {
      ys = [H / 2];
      R = 0;
    } else {
      ys = Array.from({ length: k }, (_, i) => 6 + i * g);
    }
    const XR = W - 5 - R, XL = R + 5;
    const cl = [];
    let amp, lam;
    if (k === 1) {
      amp = [uniform(rng, 2.0, Math.min(4.2, Math.max(2.1, (H - 14) / 2.5)))];
      lam = [uniform(rng, 28, 38)];
    } else {
      amp = Array.from({ length: k }, () => uniform(rng, 0.8, 1.6));
      lam = Array.from({ length: k }, () => uniform(rng, 12, 20));
    }
    const ph = Array.from({ length: k }, () => uniform(rng, 0, 6.28));
    const tp = k === 1 ? 14 : 5;

    const lane = (i, xa, xb) => {
      const L = Math.abs(xb - xa);
      const n = Math.max(1, Math.trunc(L / STEP));
      for (let j = 0; j <= n; j++) {
        const x = xa + ((xb - xa) * j) / n;
        const t = x - Math.min(xa, xb);
        const env = smooth(t / tp) * smooth((L - t) / tp);
        cl.push([x, ys[i] + amp[i] * Math.sin((2 * Math.PI * x) / lam[i] + ph[i]) * env]);
      }
    };
    const arc = (cx, cy, sign) => {
      const m = Math.trunc((Math.PI * R) / STEP);
      for (let j = 1; j < m; j++) {
        const t = (Math.PI * j) / m;
        cl.push([cx + sign * R * Math.sin(t), cy - R * Math.cos(t)]);
      }
    };
    for (let i = 0; i < k; i++) {
      const xa = i === 0 ? 1.5 : (i % 2 === 0 ? XL : XR);
      const xb = i === k - 1 ? W - 1.5 : (i % 2 === 0 ? XR : XL);
      lane(i, xa, xb);
      if (i < k - 1) {
        const mid = (ys[i] + ys[i + 1]) / 2;
        if (i % 2 === 0) arc(XR, mid, +1);
        else arc(XL, mid, -1);
      }
    }
    return [cl, ys[0], ys[ys.length - 1]];
  }

  /** Vertical extent of the track at column x, searched within [ylo, yhi]: [x, ymin, x, ymax]. */
  colExtent(x, ylo, yhi) {
    let lo = Infinity, hi = -Infinity;
    const n = Math.trunc((yhi - ylo) / 0.05);
    for (let i = 0; i < n; i++) {
      const y = ylo + i * 0.05;
      if (pointInPolygon(x, y, this.polyX, this.polyY)) {
        if (y < lo) lo = y;
        if (y > hi) hi = y;
      }
    }
    return lo === Infinity ? [x, ylo, x, yhi] : [x, lo, x, hi];
  }

  /** The direction (0-7) the track runs in near `node`: used to turn a crashed car around. */
  headingAt(node) {
    let best = 0, bd = Infinity;
    for (let k = 0; k < this.cl.length; k++) {
      const d = (this.cl[k][0] - node[0]) ** 2 + (this.cl[k][1] - node[1]) ** 2;
      if (d < bd) {
        bd = d;
        best = k;
      }
    }
    return mod(Math.round(this.tang[best] / (Math.PI / 4)), 8);
  }
}
