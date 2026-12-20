/**
 * planRender is the ONLY downsampling entry UI code may call. It routes lines to LTTB and OHLC
 * to bucket aggregation, so candles can never reach LTTB by accident.
 */
                                                                   
import { DAY, HOUR, MINUTE, SECOND, WEEK } from '../time.js';
import { lttb } from './lttb.js';
import { aggregateOhlc, medianInterval } from './ohlc-agg.js';

                           
               
                          
                     
                   
                        
 

                           
               
                         
                     
                   
                        
                                           
                      
                                                                                      
                 
 

                                             

/** Spans a trader recognises, so the badge reads 'AGG 1h' rather than 'AGG 412m'. */
const NICE_SPANS = [
  SECOND, 5 * SECOND, 15 * SECOND, 30 * SECOND,
  MINUTE, 2 * MINUTE, 3 * MINUTE, 5 * MINUTE, 10 * MINUTE, 15 * MINUTE, 30 * MINUTE,
  HOUR, 2 * HOUR, 4 * HOUR, 6 * HOUR, 8 * HOUR, 12 * HOUR,
  DAY, 2 * DAY, 3 * DAY, WEEK,
];

/** Nice spans ≥ minSpan in ascending order, continuing in whole weeks past the table. */
function* spansFrom(minSpan        )                    {
  for (const s of NICE_SPANS) if (s >= minSpan) yield s;
  for (let w = Math.max(2, Math.ceil(minSpan / WEEK)); ; w++) yield w * WEEK;
}

/**
 * Lines: LTTB to 2 × pxWidth when there are more points than that.
 * OHLC: aggregate when bars exceed pxWidth / minBarPx, on the smallest nice span that fits.
 */
export function planRender(s        , pxWidth        , { minBarPx = 2 }                        = {})             {
  if (s.kind === 'line') {
    const n = s.x.length;
    const target = Math.max(3, Math.floor(2 * pxWidth));
    if (n <= target) return { kind: 'line', method: 'none', series: s, rawCount: n, renderedCount: n };
    const out = lttb(s, target);
    return { kind: 'line', method: 'lttb', series: out, rawCount: n, renderedCount: out.x.length };
  }

  const n = s.t.length;
  const maxBars = Math.max(1, Math.floor(pxWidth / minBarPx));
  const base = medianInterval(s.t);
  if (n <= maxBars) {
    return { kind: 'ohlc', method: 'none', series: s, rawCount: n, renderedCount: n, counts: new Uint32Array(n).fill(1), spanMs: base };
  }

  const perBar = Math.ceil(n / maxBars);
  if (!(base > 0)) {
    // No usable time grid (duplicate stamps): fall back to fixed-size groups.
    const agg = aggregateOhlc(s, { by: 'count', n: perBar });
    return { kind: 'ohlc', method: 'agg', series: agg.series, rawCount: n, renderedCount: agg.counts.length, counts: agg.counts, spanMs: agg.spanMs };
  }
  // Session gaps add partial buckets, so step up the ladder until the result fits.
  for (const span of spansFrom(perBar * base)) {
    const agg = aggregateOhlc(s, { by: 'ms', span });
    if (agg.counts.length <= maxBars) {
      return { kind: 'ohlc', method: 'agg', series: agg.series, rawCount: n, renderedCount: agg.counts.length, counts: agg.counts, spanMs: span };
    }
  }
  throw new Error('unreachable: the span ladder is unbounded');
}
