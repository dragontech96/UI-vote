/**
 * Columnar series. Typed arrays transfer to workers without copying and scale past 150k bars.
 * A line is (x, y); OHLC bars are (t, o, h, l, c, v?) with t in epoch ms, ascending.
 */

                             
                        
                  
                  
 

                             
                        
                  
                  
                  
                  
                  
                   
 

                                             

                                

/** Thrown when a series reaches an algorithm built for the other kind (e.g. OHLC into LTTB). */
export class DownsampleKindError extends Error {
  constructor(message        ) {
    super(message);
    this.name = 'DownsampleKindError';
  }
}

const f64 = (a        ) => (a instanceof Float64Array ? a : Float64Array.from(a));

function sameLength(cols                                    )       {
  const lengths = Object.entries(cols).filter(([, c]) => c !== undefined);
  const n = lengths[0]?.[1]?.length;
  for (const [name, c] of lengths) if (c .length !== n) throw new RangeError(`column ${name} has ${c .length} rows, expected ${n}`);
}

export function lineSeries(x        , y        )             {
  sameLength({ x, y });
  return { kind: 'line', x: f64(x), y: f64(y) };
}

export function ohlcSeries(cols                                                                       )             {
  sameLength(cols);
  const s             = { kind: 'ohlc', t: f64(cols.t), o: f64(cols.o), h: f64(cols.h), l: f64(cols.l), c: f64(cols.c) };
  if (cols.v) s.v = f64(cols.v);
  return s;
}

export const isLine = (s        )                  => s.kind === 'line';
export const isOhlc = (s        )                  => s.kind === 'ohlc';

export const seriesLength = (s        )         => (s.kind === 'line' ? s.x.length : s.t.length);
