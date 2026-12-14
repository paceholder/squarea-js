// Heat-map classification of a multiplication product from its answer counts. Pure, no DOM.
//
//   new    never asked
//   weak   at least 40% of the answers were wrong
//   good   at least 3 answers and at most 20% wrong
//   shaky  everything in between: a few answers, or some mistakes
export function heatStatus(ok, fail) {
  const tot = ok + fail;
  if (!tot) return 'new';
  const share = fail / tot;
  if (share >= 0.4) return 'weak';
  if (tot >= 3 && share <= 0.2) return 'good';
  return 'shaky';
}

export const HEAT_COLORS = { new: '#f1f2f6', weak: '#ff9f9a', shaky: '#ffe08a', good: '#9be3b4' };

export const heatColor = (ok, fail) => HEAT_COLORS[heatStatus(ok, fail)];
