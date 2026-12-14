// Heat-map classification of a multiplication product from its answer counts. Pure, no DOM.
//
//   new    never asked
//   weak   at least 40% of the answers were wrong
//   good   at least 3 answers, at most 20% wrong, and not slow
//   shaky  everything in between: a few answers, some mistakes, or right but slow
export function heatStatus(ok, fail, slow = false) {
  const tot = ok + fail;
  if (!tot) return 'new';
  const share = fail / tot;
  if (share >= 0.4) return 'weak';
  if (tot >= 3 && share <= 0.2 && !slow) return 'good';
  return 'shaky';
}

export const HEAT_COLORS = { new: '#f1f2f6', weak: '#ff9f9a', shaky: '#ffe08a', good: '#9be3b4' };

export const heatColor = (ok, fail, slow = false) => HEAT_COLORS[heatStatus(ok, fail, slow)];
