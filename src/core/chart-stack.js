/**
 * Indicator stack geometry (DESIGN §7.1): a price pane over sub-panes that share the time axis,
 * separated by 1px gaps. Pure: heights in CSS px from the total height and the pane ratios.
 *
 *   computeStackRects(600, [0.7, 0.15, 0.15])  // price, RSI, volume
 */

                            
            
            
 

                               
                                                           
                 
                                                    
                    
                                                                         
                       
 

/**
 * `ratios[0]` is the price pane. Ratios are normalised over totalH − gapPx·(n−1). Each sub-pane
 * gets at least subMinPx (taken from the price pane); the price pane keeps at least
 * mainMinFrac·totalH (taken from the sub-panes' share above their minimum). Throws RangeError
 * when both minimums cannot fit.
 */
export function computeStackRects(totalH        , ratios                   , o               = {})              {
  const gap = o.gapPx ?? 1;
  const subMin = o.subMinPx ?? 80;
  const minMain = (o.mainMinFrac ?? 0.4) * totalH;
  const n = ratios.length;
  if (n === 0) return [];
  if (n === 1) return [{ y: 0, h: totalH }];
  if (minMain + (n - 1) * (subMin + gap) > totalH) {
    throw new RangeError(`stack of ${n} panes does not fit in ${totalH}px (price ≥ ${minMain}px, sub-panes ≥ ${subMin}px)`);
  }
  const avail = totalH - gap * (n - 1);
  const weights = ratios.map((r) => (Number.isFinite(r) && r > 0 ? r : 0));
  const sum = weights.reduce((a, b) => a + b, 0) || 1;
  const subs = weights.slice(1).map((w) => Math.max(subMin, (w / sum) * avail));
  let subTotal = subs.reduce((a, b) => a + b, 0);
  if (avail - subTotal < minMain) {
    // Shrink each sub-pane's share above its minimum, proportionally, until the price pane fits.
    const excess = subTotal - subMin * subs.length;
    const keep = excess > 0 ? Math.max(0, excess - (minMain - (avail - subTotal))) / excess : 0;
    for (let i = 0; i < subs.length; i++) subs[i] = subMin + (subs[i]  - subMin) * keep;
    subTotal = subs.reduce((a, b) => a + b, 0);
  }
  const heights = [avail - subTotal, ...subs];
  const out              = [];
  let y = 0;
  for (const h of heights) {
    out.push({ y, h });
    y += h + gap;
  }
  return out;
}
