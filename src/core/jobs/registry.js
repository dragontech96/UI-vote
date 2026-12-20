/**
 * Job kinds the compute worker can run. Each entry is a pure function of (input, ctx); the same
 * registry runs in workers/compute.worker.ts and, in tests, in-process through createRunner.
 * Add a kind here, then submit it with pool.submit({kind, input, label}).
 */
import { fmtCount } from '../format.js';
import { MemoryTablePort } from '../ports/memory-table.js';
                                                                      
                                                                 

                                 
                                                   
                       
                 
 

function checkPeriod(period        )         {
  if (!Number.isInteger(period) || period < 1) throw new RangeError(`period must be a positive integer, got ${period}`);
  return period;
}

/** Simple moving average; NaN until `period` values exist. */
export function sma({ values, period }                )               {
  const n = checkPeriod(period);
  const out = new Float64Array(values.length).fill(NaN);
  let sum = 0;
  for (let i = 0; i < values.length; i++) {
    sum += values[i] ;
    if (i >= n) sum -= values[i - n] ;
    if (i >= n - 1) out[i] = sum / n;
  }
  return out;
}

/** Exponential moving average, alpha = 2/(n+1), seeded with the SMA of the first `period` values. */
export function ema({ values, period }                )               {
  const n = checkPeriod(period);
  const out = new Float64Array(values.length).fill(NaN);
  if (values.length < n) return out;
  const alpha = 2 / (n + 1);
  let prev = 0;
  for (let i = 0; i < n; i++) prev += values[i] ;
  prev /= n;
  out[n - 1] = prev;
  for (let i = n; i < values.length; i++) out[i] = prev = alpha * values[i]  + (1 - alpha) * prev;
  return out;
}

/** Relative Strength Index with Wilder smoothing; first value at index `period`. */
export function rsi({ values, period }                )               {
  const n = checkPeriod(period);
  const out = new Float64Array(values.length).fill(NaN);
  if (values.length <= n) return out;
  let gain = 0;
  let loss = 0;
  for (let i = 1; i <= n; i++) {
    const d = values[i]  - values[i - 1] ;
    if (d > 0) gain += d;
    else loss -= d;
  }
  gain /= n;
  loss /= n;
  const value = () => (loss === 0 ? (gain === 0 ? 50 : 100) : 100 - 100 / (1 + gain / loss));
  out[n] = value();
  for (let i = n + 1; i < values.length; i++) {
    const d = values[i]  - values[i - 1] ;
    gain = (gain * (n - 1) + Math.max(d, 0)) / n;
    loss = (loss * (n - 1) + Math.max(-d, 0)) / n;
    out[i] = value();
  }
  return out;
}

                                  
                   
               
 

/** Screener / journal / earnings filter and sort, off the main thread. */
function tableQuery({ table, query }                 , ctx            )        {
  const frame = new MemoryTablePort([table]).query(query);
  ctx.summarize(`Local · ${fmtCount(frame.total)} rows`);
  return frame;
}

                             
             
                                                        
                 
                                                                             
                
 

/** Pill scenarios: a cancellable wait with determinate progress. */
async function demoSleep({ ms, steps = 10, fail }            , ctx            )                                           {
  const k = Math.max(1, Math.floor(steps));
  for (let i = 0; i < k; i++) {
    await ctx.sleep(ms / k);
    if (ctx.cancelled()) return undefined;
    ctx.progress((i + 1) / k);
  }
  if (fail) throw new Error(fail);
  ctx.summarize(`Slept ${ms}ms`);
  return { sleptMs: ms };
}

const KINDS = {
  'indicator.sma': sma                                              ,
  'indicator.ema': ema                                              ,
  'indicator.rsi': rsi                                              ,
  'table.query': tableQuery                                        ,
  'demo.sleep': demoSleep                                     ,
};

                                         

export const JOBS              = Object.freeze(KINDS);
