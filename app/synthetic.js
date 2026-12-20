/**
 * Seeded synthetic data for the gallery and exemplars. Deterministic, offline, no network.
 * Real pages get series and tables from the Local Vault (VaultPort / TablePort) instead.
 */
import { ohlcSeries,                 } from '../src/core/series.js';
                                                                                 

/** mulberry32: small seeded PRNG in [0, 1). */
export function rng(seed        )               {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** n bars of intervalMs ending at the bar that contains `endMs`, as a random walk around `start`. */
export function syntheticBars(n        , { seed = 1, intervalMs = 60_000, endMs = Date.now(), start = 5000, vol = 0.0008 } = {})             {
  const r = rng(seed);
  const last = Math.floor(endMs / intervalMs) * intervalMs;
  const t = new Float64Array(n);
  const o = new Float64Array(n);
  const h = new Float64Array(n);
  const l = new Float64Array(n);
  const c = new Float64Array(n);
  const v = new Float64Array(n);
  let price = start;
  for (let i = 0; i < n; i++) {
    const step = price * vol;
    const open = price;
    const close = open + (r() - 0.5) * 2 * step + Math.sin(i / 90) * step * 0.15;
    t[i] = last - (n - 1 - i) * intervalMs;
    o[i] = open;
    c[i] = close;
    h[i] = Math.max(open, close) + r() * step;
    l[i] = Math.min(open, close) - r() * step;
    v[i] = Math.round(200 + r() * 1800 + (i % 390 < 30 ? 2000 : 0));
    price = close;
  }
  return ohlcSeries({ t, o, h, l, c, v });
}

const SECTORS = ['Technology', 'Energy', 'Financials', 'Health', 'Industrials', 'Materials', 'Utilities', 'Consumer'];
const VENUES = ['NASDAQ', 'NYSE', 'ARCA', 'OTC'];

export const SCREENER_COLUMNS                       = [
  { key: 'sym', label: 'Symbol', type: 'string', ch: 12 },
  { key: 'venue', label: 'Venue', type: 'string', ch: 9 },
  { key: 'sector', label: 'Sector', type: 'string', ch: 13 },
  { key: 'last', label: 'Last', type: 'number', dp: 2, ch: 10 },
  { key: 'chg', label: 'Chg', type: 'number', dp: 2, unit: 'pts', delta: true, ch: 12 },
  { key: 'chgPct', label: 'Chg %', type: 'number', dp: 2, unit: '%', delta: true, ch: 10 },
  { key: 'vol', label: 'Volume', type: 'number', dp: 1, unit: 'K', ch: 11 },
  { key: 'relVol', label: 'Rel Vol', type: 'number', dp: 2, unit: '×', ch: 9 },
  { key: 'rsi', label: 'RSI 14', type: 'number', dp: 1, ch: 8 },
  { key: 'perfW', label: 'Perf W', type: 'number', dp: 2, unit: '%', delta: true, ch: 10 },
  { key: 'perfM', label: 'Perf M', type: 'number', dp: 2, unit: '%', delta: true, ch: 10 },
  { key: 'atrPct', label: 'ATR %', type: 'number', dp: 2, unit: '%', ch: 9 },
  { key: 'beta', label: 'Beta', type: 'number', dp: 2, ch: 8 },
  { key: 'dist52H', label: 'From 52W H', type: 'number', dp: 2, unit: '%', delta: true, ch: 12 },
  { key: 'pe', label: 'P/E', type: 'number', dp: 1, ch: 8 },
  { key: 'revYoY', label: 'Rev YoY', type: 'number', dp: 1, unit: '%', delta: true, ch: 10 },
];

function symbol(r              )         {
  const A = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ';
  const len = 2 + Math.floor(r() * 3);
  let s = '';
  for (let i = 0; i < len; i++) s += A[Math.floor(r() * 26)];
  return s;
}

/** ~n screener rows with some nulls (rendered as —). */
export function screenerTable(n = 5000, seed = 7)            {
  const r = rng(seed);
  const rows        = [];
  for (let i = 0; i < n; i++) {
    const last = Math.round((2 + r() * 400) * 100) / 100;
    const chgPct = (r() - 0.48) * 8;
    const maybe = (v        , p = 0.04) => (r() < p ? null : Math.round(v * 100) / 100);
    rows.push({
      sym: `${symbol(r)}${i % 7 === 0 ? '.' + String.fromCharCode(65 + (i % 3)) : ''}`,
      venue: VENUES[Math.floor(r() * VENUES.length)] ,
      sector: SECTORS[Math.floor(r() * SECTORS.length)] ,
      last,
      chg: Math.round(last * chgPct) / 100,
      chgPct: Math.round(chgPct * 100) / 100,
      vol: Math.round(r() * 90_000) / 10,
      relVol: Math.round((0.2 + r() * r() * 5) * 100) / 100,
      rsi: Math.round((15 + r() * 70) * 10) / 10,
      perfW: maybe((r() - 0.47) * 14),
      perfM: maybe((r() - 0.45) * 30),
      atrPct: Math.round((0.6 + r() * 7) * 100) / 100,
      beta: maybe(0.2 + r() * 2.2),
      dist52H: Math.round(-r() * r() * 60 * 100) / 100,
      pe: maybe(4 + r() * 60, 0.12),
      revYoY: maybe((r() - 0.35) * 60, 0.1),
    });
  }
  return { name: 'screener', columns: SCREENER_COLUMNS, rows };
}

/** A small trade journal for the journal-filter network scenario (points framing only). */
export function journalTable(n = 600, seed = 11)            {
  const r = rng(seed);
  const rows        = [];
  const tags = ['ORB', 'VWAP fade', 'Trend pull', 'Range break'];
  for (let i = 0; i < n; i++) {
    rows.push({
      id: `T${String(i + 1).padStart(4, '0')}`,
      tag: tags[Math.floor(r() * tags.length)] ,
      side: r() < 0.5 ? 'Long' : 'Short',
      pts: Math.round((r() - 0.45) * 40 * 4) / 4,
      r: Math.round((r() - 0.42) * 4 * 100) / 100,
    });
  }
  return {
    name: 'journal',
    columns: [
      { key: 'id', label: 'Trade', type: 'string' },
      { key: 'tag', label: 'Setup', type: 'string' },
      { key: 'side', label: 'Side', type: 'string' },
      { key: 'pts', label: 'Result', type: 'number', dp: 2, unit: 'pts', delta: true },
      { key: 'r', label: 'R', type: 'number', dp: 2, unit: 'R', delta: true },
    ],
    rows,
  };
}
