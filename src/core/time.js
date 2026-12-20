/**
 * Time arithmetic on epoch milliseconds (UTC). Callers pass `now` in; nothing here reads a clock.
 */

export const SECOND = 1000;
export const MINUTE = 60 * SECOND;
export const HOUR = 60 * MINUTE;
export const DAY = 24 * HOUR;
export const WEEK = 7 * DAY;

/** Pass as `originMs` to align weekly bars to Monday 00:00 UTC (the epoch fell on a Thursday). */
export const WEEK_ORIGIN_MONDAY = 4 * DAY;

/** Open time of the bar containing tMs on a grid of intervalMs anchored at originMs. */
export function barStart(tMs        , intervalMs        , originMs = 0)         {
  return originMs + Math.floor((tMs - originMs) / intervalMs) * intervalMs;
}

/** Milliseconds until the current bar closes; feed this to fmtCountdown for the axis tag. */
export function barCloseIn(nowMs        , intervalMs        , originMs = 0)         {
  return barStart(nowMs, intervalMs, originMs) + intervalMs - nowMs;
}

const pad2 = (n        ) => String(n).padStart(2, '0');

/** 'HH:MM:SS' in UTC, for the status-strip clock. */
export function utcClock(ms        )         {
  const d = new Date(ms);
  return `${pad2(d.getUTCHours())}:${pad2(d.getUTCMinutes())}:${pad2(d.getUTCSeconds())}`;
}

/** 'YYYY-MM-DD HH:MM:SS UTC', for provenance (last sync) readouts. */
export function utcStamp(ms        )         {
  const d = new Date(ms);
  return `${d.getUTCFullYear()}-${pad2(d.getUTCMonth() + 1)}-${pad2(d.getUTCDate())} ${utcClock(ms)} UTC`;
}
