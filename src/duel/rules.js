// Plaid Duel rules. Two dots walk along the lines of a plaid field, leaving trails.
// Whoever cannot make a step loses. This module has no DOM access, so it can be tested in Node.

export const N = 20; // squares per side, so (N+1) x (N+1) grid nodes
export const RED = 0;
export const BLUE = 1;
export const DIRS = [[0, -1], [0, 1], [-1, 0], [1, 0]];

export class Game {
  constructor(n = N) {
    this.n = n;
    this.reset();
  }

  reset() {
    this.visited = new Map(); // node key -> player who visited it
    this.edges = [];          // [from, to, player] segments, for drawing
    this.pos = [null, null];  // current head of each player
    this.turn = RED;
    this.phase = 'place';     // 'place' -> 'play' -> 'over'
  }

  /** Integer key of a node [x, y], used as the visited-map key. */
  key([x, y]) {
    return y * (this.n + 1) + x;
  }

  /**
   * A player may not touch the border of its own colour:
   * red owns the top and left borders, blue the bottom and right ones.
   */
  forbidden(p, [x, y]) {
    return p === RED ? x === 0 || y === 0 : x === this.n || y === this.n;
  }

  /** Free neighbour nodes player p could step to from pos (`vis` lets the AI try hypothetical trails). */
  moves(pos, p, vis = this.visited) {
    const [x, y] = pos;
    const out = [];
    for (const [dx, dy] of DIRS) {
      const m = [x + dx, y + dy];
      if (m[0] < 0 || m[0] > this.n || m[1] < 0 || m[1] > this.n) continue;
      if (vis.has(this.key(m)) || this.forbidden(p, m)) continue;
      out.push(m);
    }
    return out;
  }

  /** Place the start dot of the player whose turn it is. Returns false if the node is not allowed. */
  place(node) {
    if (this.phase !== 'place') return false;
    if (this.visited.has(this.key(node)) || this.forbidden(this.turn, node)) return false;
    this.pos[this.turn] = node;
    this.visited.set(this.key(node), this.turn);
    if (this.turn === RED) {
      this.turn = BLUE;
    } else {
      this.turn = RED;
      this.phase = 'play';
    }
    return true;
  }

  /** Move the player whose turn it is to a neighbouring node. Returns false if the move is illegal. */
  step(node) {
    if (this.phase !== 'play') return false;
    const p = this.turn;
    if (!this.moves(this.pos[p], p).some((m) => m[0] === node[0] && m[1] === node[1])) return false;
    this.edges.push([this.pos[p], node, p]);
    this.pos[p] = node;
    this.visited.set(this.key(node), p);
    this.turn = 1 - p;
    if (this.moves(this.pos[this.turn], this.turn).length === 0) this.phase = 'over';
    return true;
  }

  /** The winner once the game is over: the player who made the last step. */
  get winner() {
    return this.phase === 'over' ? 1 - this.turn : null;
  }
}
