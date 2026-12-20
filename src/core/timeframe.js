/**
 * Timeframe grammar for the inline switcher (DESIGN §8): '5' → 5m, '60' → 1h, '240' → 4h,
 * '1D' → daily, '1W', '1M' (month). Units D, W and H are case-insensitive; 'M' is month, 'm' minute.
 */
import { DAY, HOUR, MINUTE, WEEK } from './time.js';

                                                        

                            
            
                      
 

const UNIT                                = { m: 'm', h: 'h', H: 'h', d: 'D', D: 'D', w: 'W', W: 'W', M: 'M' };
const UNIT_MS                                         = { m: MINUTE, h: HOUR, D: DAY, W: WEEK };

/** Parses switcher input; null when it is not a timeframe. Whole hours of minutes fold to h. */
export function parseTimeframe(input        )                   {
  const m = /^(\d*)([mhHdDwWM]?)$/.exec(input.trim());
  if (!m || (m[1] === '' && m[2] === '')) return null;
  const n = m[1] === '' ? 1 : Number(m[1]);
  if (!Number.isSafeInteger(n) || n < 1) return null;
  const unit = m[2] === '' ? 'm' : UNIT[m[2] ] ;
  if (unit === 'm' && n % 60 === 0) return { n: n / 60, unit: 'h' };
  return { n, unit };
}

/** '1h', '15m', '1D'. */
export const timeframeLabel = (tf           )         => `${tf.n}${tf.unit}`;

/** Bar duration in ms; null for months, which are calendar spans. */
export function timeframeMs(tf           )                {
  const unit = UNIT_MS[tf.unit];
  return unit === undefined ? null : tf.n * unit;
}
