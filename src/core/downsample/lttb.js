/**
 * Largest-Triangle-Three-Buckets for LINE and macro series only (DESIGN §2.3, §9.8).
 * OHLC must never come here: it would drop wicks. UI code calls planRender, never this directly;
 * the static audit allows only downsample/plan.ts to import this module.
 */
import { DownsampleKindError,                 } from '../series.js';

/**
 * Downsamples to `target` points (minimum 3), keeping both endpoints and picking, per bucket,
 * the point forming the largest triangle with the previous pick and the next bucket's mean.
 * Returns the input itself when it already has ≤ target points.
 */
export function lttb(s            , target        )             {
  if ((s                    ).kind !== 'line') throw new DownsampleKindError('LTTB is for line series only; aggregate OHLC with aggregateOhlc');

  const n = s.x.length;
  const m = Math.max(3, Math.floor(target));
  if (n <= m) return s;

  const { x, y } = s;
  const ox = new Float64Array(m);
  const oy = new Float64Array(m);
  const every = (n - 2) / (m - 2);
  let a = 0;
  ox[0] = x[0] ;
  oy[0] = y[0] ;

  for (let i = 0; i < m - 2; i++) {
    // Mean of the next bucket (the last point for the final bucket).
    const nextFrom = Math.floor((i + 1) * every) + 1;
    const nextTo = Math.min(Math.floor((i + 2) * every) + 1, n);
    let cx = 0;
    let cy = 0;
    for (let j = nextFrom; j < nextTo; j++) {
      cx += x[j] ;
      cy += y[j] ;
    }
    const len = nextTo - nextFrom;
    cx /= len;
    cy /= len;

    const from = Math.floor(i * every) + 1;
    const to = Math.floor((i + 1) * every) + 1;
    const ax = x[a] ;
    const ay = y[a] ;
    let best = from;
    let bestArea = -1;
    for (let j = from; j < to; j++) {
      const area = Math.abs((ax - cx) * (y[j]  - ay) - (ax - x[j] ) * (cy - ay));
      if (area > bestArea) {
        bestArea = area;
        best = j;
      }
    }
    ox[i + 1] = x[best] ;
    oy[i + 1] = y[best] ;
    a = best;
  }

  ox[m - 1] = x[n - 1] ;
  oy[m - 1] = y[n - 1] ;
  return { kind: 'line', x: ox, y: oy };
}
