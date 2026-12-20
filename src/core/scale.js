/**
 * Linear scales and tick generation for the exemplar painters. Price axes pass a flipped range
 * ([height, 0]) so higher prices draw higher; time scales are linear over epoch ms.
 */
import { DAY, HOUR, MINUTE, SECOND, WEEK } from './time.js';

                              
                                             
                                            
                         
                             
 

export function linearScale(domain                           , range                           )              {
  const [d0, d1] = domain;
  const [r0, r1] = range;
  if (d0 === d1) {
    const mid = (r0 + r1) / 2;
    return { domain, range, map: () => mid, invert: () => d0 };
  }
  const k = (r1 - r0) / (d1 - d0);
  return { domain, range, map: (v) => r0 + (v - d0) * k, invert: (px) => d0 + (px - r0) / k };
}

/** Rounds a raw step to 1, 2 or 5 × 10^k. */
function niceStep(raw        )         {
  const exp = Math.floor(Math.log10(raw));
  const f = raw / 10 ** exp;
  const nice = f < 1.5 ? 1 : f < 3 ? 2 : f < 7 ? 5 : 10;
  return nice * 10 ** exp;
}

/** Multiples of `step` inside [min, max], free of floating-point dust. */
function multiples(min        , max        , step        , decimals        )           {
  const eps = 1e-9;
  const out           = [];
  for (let k = Math.ceil(min / step - eps), end = Math.floor(max / step + eps); k <= end; k++) {
    out.push(Number((k * step).toFixed(decimals)));
  }
  return out;
}

/** Roughly `count` round-numbered ticks within [min, max] (either order). */
export function niceTicks(min        , max        , count        )           {
  if (!(count > 0) || !Number.isFinite(min) || !Number.isFinite(max)) return [];
  if (min > max) [min, max] = [max, min];
  if (min === max) return [min];
  const step = niceStep((max - min) / count);
  return multiples(min, max, step, Math.max(0, -Math.floor(Math.log10(step))));
}

const TIME_STEPS = [
  SECOND, 5 * SECOND, 15 * SECOND, 30 * SECOND,
  MINUTE, 5 * MINUTE, 15 * MINUTE, 30 * MINUTE,
  HOUR, 2 * HOUR, 4 * HOUR, 6 * HOUR, 12 * HOUR,
  DAY, WEEK,
];

/** Roughly `count` ticks on whole UTC time steps (1s … 1W, then whole weeks). */
export function timeTicks(fromMs        , toMs        , count        )           {
  if (!(count > 0) || !(toMs > fromMs)) return [];
  const raw = (toMs - fromMs) / count;
  const step = TIME_STEPS.find((s) => s >= raw) ?? Math.ceil(raw / WEEK) * WEEK;
  return multiples(fromMs, toMs, step, 0);
}
