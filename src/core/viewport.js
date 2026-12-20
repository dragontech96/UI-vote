/**
 * Chart viewport maths (DESIGN §7.1), pure. A viewport is a window of fractional bar indices
 * [from, to): bar i occupies x ∈ [(i − from)·ppb, (i + 1 − from)·ppb) and its centre is at
 * (i + 0.5 − from)·ppb. dom/chart-controller.ts maps pointer and wheel input onto these.
 */

                           
                                                           
               
                                                                                     
             
 

                               
                                  
               
                                                
                      
                                               
                      
                                                              
                        
 

export function pxPerBar(vp          , plotW        )         {
  return plotW / (vp.to - vp.from);
}

/** Fractional bar index under x. */
export function barAtPx(vp          , x        , plotW        )         {
  return vp.from + x / pxPerBar(vp, plotW);
}

/** x of fractional bar index i (the left edge of bar i when i is an integer). */
export function pxAtBar(vp          , i        , plotW        )         {
  return (i - vp.from) * pxPerBar(vp, plotW);
}

/** Nearest integer bar under x and the x of its centre (the crosshair snap). */
export function snapToBar(vp          , x        , plotW        )                               {
  const index = Math.floor(barAtPx(vp, x, plotW));
  return { index, x: pxAtBar(vp, index + 0.5, plotW) };
}

/** Drag by dxPx: dragging right (dx > 0) reveals earlier bars. Width is preserved. */
export function panViewport(vp          , dxPx        , plotW        )           {
  const d = dxPx / pxPerBar(vp, plotW);
  return { from: vp.from - d, to: vp.to - d };
}

/** factor > 1 zooms in. The bar under anchorPx stays under anchorPx. */
export function zoomViewport(vp          , factor        , anchorPx        , plotW        )           {
  if (factor === 1 || !(factor > 0)) return { from: vp.from, to: vp.to };
  const anchor = barAtPx(vp, anchorPx, plotW);
  const width = (vp.to - vp.from) / factor;
  const from = anchor - (anchorPx / plotW) * width;
  return { from, to: from + width };
}

/**
 * Width clamped to [minVisible, min(maxVisible, bars + rightPadBars)]; to ≤ bars + rightPadBars;
 * from ≥ 0 unless the window is wider than the series.
 */
export function clampViewport(vp          , o              )           {
  const minVisible = o.minVisible ?? 10;
  const maxVisible = o.maxVisible ?? 5000;
  const pad = o.rightPadBars ?? 5;
  const limit = o.bars + pad;
  const hi = Math.min(maxVisible, limit);
  const lo = Math.min(minVisible, hi);
  const width = Math.min(hi, Math.max(lo, vp.to - vp.from));
  let from = vp.from;
  if (from + width > limit) from = limit - width;
  if (width <= o.bars && from < 0) from = 0;
  if (width > o.bars && from < 0) from = Math.max(from, limit - width);
  return { from, to: from + width };
}

/** The latest bars at barPx (default 6) per bar, right-padded by rightPadBars (default 5), then clamped. */
export function fitViewport(bars        , plotW        , o                                            = {})           {
  const barPx = o.barPx ?? 6;
  const pad = o.rightPadBars ?? 5;
  const to = bars + pad;
  return clampViewport({ from: to - plotW / barPx, to }, { bars, rightPadBars: pad });
}

/**
 * Price range over the integer bars in [floor(from), ceil(to)), padded by padFrac (default 0.06)
 * of the span on each side. NaN and missing values are ignored; an empty window is {0, 1}.
 */
export function yRange(highs                   , lows                   , from        , to        , padFrac = 0.06)                               {
  const a = Math.max(0, Math.floor(from));
  const b = Math.min(Math.max(highs.length, lows.length), Math.ceil(to));
  let min = Infinity;
  let max = -Infinity;
  for (let i = a; i < b; i++) {
    const h = highs[i];
    const l = lows[i];
    if (typeof h === 'number' && Number.isFinite(h)) {
      if (h > max) max = h;
      if (h < min) min = h;
    }
    if (typeof l === 'number' && Number.isFinite(l)) {
      if (l < min) min = l;
      if (l > max) max = l;
    }
  }
  if (min === Infinity) return { min: 0, max: 1 };
  const pad = (max - min) * padFrac;
  return { min: min - pad, max: max + pad };
}
