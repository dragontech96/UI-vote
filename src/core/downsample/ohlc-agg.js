/**
 * Deterministic OHLC bucket aggregation: open = first, high = max, low = min, close = last,
 * volume = sum. Highs and lows are never dropped, which is why OHLC uses this and never LTTB.
 */
                                               

                                                                             

                             
                     
                                                              
                      
                                                                                            
                 
 

/** Median gap between consecutive timestamps: the nominal bar interval, robust to session gaps. */
export function medianInterval(t              )         {
  if (t.length < 2) return 0;
  const gaps = new Float64Array(t.length - 1);
  for (let i = 1; i < t.length; i++) gaps[i - 1] = t[i]  - t[i - 1] ;
  gaps.sort();
  return gaps[gaps.length >> 1] ;
}

/**
 * Folds bars into buckets. `count` takes n consecutive bars from index 0; `ms` uses edges at
 * t[0] + k·span and skips empty buckets, stamping each output bar with its bucket's left edge.
 */
export function aggregateOhlc(s            , bucket        )             {
  if ((s                    ).kind !== 'ohlc') throw new TypeError('aggregateOhlc needs an OHLC series');
  const { t, o, h, l, c, v } = s;
  const n = t.length;

  // Bucket key per bar, then a single pass that folds runs of equal keys.
  let keyOf                       ;
  let stamp                                        ;
  let spanMs        ;
  if (bucket.by === 'count') {
    const size = Math.max(1, Math.floor(bucket.n));
    keyOf = (i) => Math.floor(i / size);
    stamp = (_key, first) => t[first] ;
    spanMs = size * medianInterval(t);
  } else {
    const span = bucket.span;
    if (!(span > 0)) throw new RangeError('span must be > 0');
    for (let i = 1; i < n; i++) if (t[i]  < t[i - 1] ) throw new RangeError(`timestamps must ascend (index ${i})`);
    const t0 = t[0] ?? 0;
    keyOf = (i) => Math.floor((t[i]  - t0) / span);
    stamp = (key) => t0 + key * span;
    spanMs = span;
  }

  const ot           = [], oo           = [], oh           = [], ol           = [], oc           = [], ov           = [], counts           = [];
  let i = 0;
  while (i < n) {
    const key = keyOf(i);
    const first = i;
    let hi = -Infinity;
    let lo = Infinity;
    let vol = 0;
    while (i < n && keyOf(i) === key) {
      if (h[i]  > hi) hi = h[i] ;
      if (l[i]  < lo) lo = l[i] ;
      if (v) vol += v[i] ;
      i++;
    }
    ot.push(stamp(key, first));
    oo.push(o[first] );
    oh.push(hi === -Infinity ? NaN : hi);
    ol.push(lo === Infinity ? NaN : lo);
    oc.push(c[i - 1] );
    ov.push(vol);
    counts.push(i - first);
  }

  const series             = {
    kind: 'ohlc',
    t: Float64Array.from(ot),
    o: Float64Array.from(oo),
    h: Float64Array.from(oh),
    l: Float64Array.from(ol),
    c: Float64Array.from(oc),
  };
  if (v) series.v = Float64Array.from(ov);
  return { series, counts: Uint32Array.from(counts), spanMs };
}
