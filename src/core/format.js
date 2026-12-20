/**
 * Display formatting for numerals (DESIGN §5). Every function maps null, undefined, NaN and
 * ±Infinity to NULL ('—'), writes negatives with the true minus U+2212, and never emits
 * currency: performance is framed in points, ticks, bps or R only.
 * Grouping is fixed (',' thousands, '.' decimals) so output never depends on the viewer's locale.
 */
import { DAY, HOUR, MINUTE, SECOND, WEEK } from './time.js';

export const MINUS = '\u2212';
export const NULL = '\u2014';

                                              
                                         

/** A signed value with its direction and a unit rendered apart (as a 10px tertiary suffix). */
                            
               
           
               
 

                                                     

const missing = (v       )                        => v === null || v === undefined || !Number.isFinite(v);

function group(digits        )         {
  return digits.replace(/\B(?=(\d{3})+(?!\d))/g, ',');
}

/** Unsigned magnitude with grouping, e.g. 59351 -> '59,351.0' at dp 1. */
function magnitude(abs        , dp        )         {
  const [int = '0', frac] = abs.toFixed(dp).split('.');
  return frac === undefined ? group(int) : `${group(int)}.${frac}`;
}

/** True when v rounds to zero at dp decimals (so it prints without a sign). */
const roundsToZero = (v        , dp        ) => Number(Math.abs(v).toFixed(dp)) === 0;

export function fmtNum(v       , { dp = 2 }                  = {})         {
  if (missing(v)) return NULL;
  const body = magnitude(Math.abs(v), dp);
  return v < 0 && !roundsToZero(v, dp) ? MINUS + body : body;
}

/** Signed delta: '+79.0' / '−79.0' / '0.0'. With glyph: '▲ +79.0' / '▼ −79.0'. */
export function fmtDelta(v       , { dp = 2, unit = '', glyph = false }                                                  = {})            {
  if (missing(v)) return { text: NULL, dir: 'flat', unit };
  const body = magnitude(Math.abs(v), dp);
  if (roundsToZero(v, dp)) return { text: body, dir: 'flat', unit };
  const up = v > 0;
  const signed = (up ? '+' : MINUS) + body;
  return { text: glyph ? `${up ? '▲' : '▼'} ${signed}` : signed, dir: up ? 'up' : 'down', unit };
}

/** v is already in percent units: -0.13 -> '−0.13%'. */
export function fmtPct(v       , { dp = 2, signed = false }                                    = {})         {
  if (missing(v)) return NULL;
  return `${signed ? fmtDelta(v, { dp }).text : fmtNum(v, { dp })}%`;
}

const COMPACT = [
  ['', 1],
  ['K', 1e3],
  ['M', 1e6],
  ['B', 1e9],
  ['T', 1e12],
]         ;

/** 48900 -> {value:'48.9', suffix:'K'}. Below 1,000 the value is a whole number with no suffix. */
export function fmtCompact(v       , { dp = 1 }                  = {})                                    {
  if (missing(v)) return { value: NULL, suffix: '' };
  const abs = Math.abs(v);
  let i = COMPACT.length - 1;
  while (i > 0 && abs < COMPACT[i] [1]) i--;
  let digits = i === 0 ? 0 : dp;
  let scaled = Number((abs / COMPACT[i] [1]).toFixed(digits));
  if (scaled >= 1000 && i < COMPACT.length - 1) {
    i++;
    digits = dp;
    scaled = Number((abs / COMPACT[i] [1]).toFixed(digits));
  }
  const body = magnitude(scaled, digits);
  return { value: v < 0 && scaled !== 0 ? MINUS + body : body, suffix: COMPACT[i] [0] };
}

/** Whole-number count with grouping: 8020 -> '8,020'. */
export function fmtCount(v       )         {
  return fmtNum(missing(v) ? v : Math.round(v), { dp: 0 });
}

/** Compact elapsed time in the largest whole unit: '12s', '4m', '2h', '3d'. Callers add 'ago'. */
export function fmtAge(ms       )         {
  if (missing(ms)) return NULL;
  const t = Math.max(0, ms);
  if (t < MINUTE) return `${Math.floor(t / SECOND)}s`;
  if (t < HOUR) return `${Math.floor(t / MINUTE)}m`;
  if (t < DAY) return `${Math.floor(t / HOUR)}h`;
  return `${Math.floor(t / DAY)}d`;
}

const pad2 = (n        ) => String(n).padStart(2, '0');

/** Remaining time to bar close, floored to whole seconds: '55:54', or '1:02:03' from an hour up. */
export function fmtCountdown(ms       )         {
  if (missing(ms)) return NULL;
  const s = Math.floor(Math.max(0, ms) / SECOND);
  const h = Math.floor(s / 3600);
  const mm = pad2(Math.floor((s % 3600) / 60));
  const ss = pad2(s % 60);
  return h > 0 ? `${h}:${mm}:${ss}` : `${mm}:${ss}`;
}

const INTERVAL_UNITS = [
  ['W', WEEK],
  ['D', DAY],
  ['h', HOUR],
  ['m', MINUTE],
  ['s', SECOND],
  ['ms', 1],
]         ;

/** A span named by the largest unit that divides it exactly: '1h', '90m', '1D', '1W'. */
export function fmtInterval(ms       )         {
  if (missing(ms) || ms <= 0 || !Number.isInteger(ms)) return NULL;
  for (const [unit, size] of INTERVAL_UNITS) if (ms % size === 0) return `${ms / size}${unit}`;
  return NULL;
}

const PERF_DP                           = { pts: 2, ticks: 0, bps: 1, R: 2 };

/** Trade performance in points-only framing: signed, unit kept apart for the suffix span. */
export function fmtPerf(v       , unit          , { dp = PERF_DP[unit] }                  = {})            {
  return fmtDelta(v, { dp, unit });
}
