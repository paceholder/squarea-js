// How big the racing sheet is for a given stage size. Pure, so it can be tested.
//
// Squares are at least CELL pixels. On big screens the sheet would get huge (and the race very
// long: a Hard car needs about 49 moves on a 92x42 sheet but about 17 on a 48x30 one), so past
// MAX_W x MAX_H squares the squares themselves grow to fill the stage instead.

export const CELL = 20; // smallest square, in pixels
export const M = 14; // margin around the sheet, in pixels
export const MAX_W = 56;
export const MAX_H = 34;

/**
 * Square size in pixels and sheet size in squares for a stage of cw x ch pixels. The sheet always
 * fits the stage; on very wide stages it gets more columns than MAX_W.
 */
export function sheetLayout(cw, ch, minW, minH) {
  const iw = Math.max(0, cw - 2 * M);
  const ih = Math.max(0, ch - 2 * M);
  if (iw === 0 || ih === 0) return { cell: CELL, W: minW, H: minH }; // hidden tab: nothing to fit
  let cell = Math.max(CELL, iw / MAX_W, ih / MAX_H);
  const H = Math.max(minH, Math.floor(ih / cell));
  cell = Math.min(cell, ih / H); // the minimum height may need smaller squares to fit
  const W = Math.max(minW, Math.floor(iw / cell));
  cell = Math.min(cell, iw / W);
  return { cell, W, H };
}
