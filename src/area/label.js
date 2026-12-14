// The "4 × 5 = 20" written in the middle of every claimed rectangle. Pure sizing logic, so it can
// be tested without a canvas.

export const labelText = (w, h) => `${w} × ${h} = ${w * h}`;

const LINE = 1.2; // text height as a multiple of the font size

/**
 * Largest font size at which a label fits inside a rectangle of wPx x hPx pixels, written either
 * horizontally or turned to run along the height (better for narrow, tall rectangles).
 * `widthAt(size)` is the text width in pixels at a font size. Returns { size, vertical }, or null
 * when even `minSize` does not fit.
 */
export function fitLabel(wPx, hPx, widthAt, { maxSize, minSize = 9, pad = 5 }) {
  const perPx = widthAt(100) / 100; // text width per pixel of font size
  const fit = (along, across) => Math.min(maxSize, (along - 2 * pad) / perPx, (across - 2 * pad) / LINE);
  const flat = fit(wPx, hPx);
  const turned = fit(hPx, wPx);
  const vertical = turned > flat;
  const size = vertical ? turned : flat;
  return size >= minSize ? { size, vertical } : null;
}
