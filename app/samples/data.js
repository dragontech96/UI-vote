/**
 * Deterministic synthetic data for the v2 sample pages (DESIGN.md v2, BUILD-CONTRACT-v2 §4).
 * Fixed seeds and a fixed END_MS, so every page renders the same numbers on every load.
 * Offline only: nothing here touches the network, the clock or storage.
 */
import { rng, screenerTable, syntheticBars } from '../synthetic.js';
                                                           
                                                                                    

/** Friday 2026-12-18 20:59 UTC: the last bar of every synthetic series ends here. */
export const END_MS = Date.UTC(2026, 11, 18, 20, 59);
export const MINUTE = 60_000;

                             
              
               
                
                
              
             
                                                                                      
               
                              
 

export const FUTURES                        = [
  { sym: 'ES1!', name: 'E-mini S&P 500', venue: 'CME', start: 6050, vol: 0.0007, dp: 2, unit: 'pts', keywords: ['spx', 's&p 500'] },
  { sym: 'NQ1!', name: 'E-mini Nasdaq 100', venue: 'CME', start: 21480, vol: 0.0009, dp: 2, unit: 'pts', keywords: ['nasdaq', 'ndx'] },
  { sym: 'YM1!', name: 'E-mini Dow', venue: 'CBOT', start: 43820, vol: 0.0006, dp: 0, unit: 'pts', keywords: ['dow', 'djia'] },
  { sym: 'RTY1!', name: 'E-mini Russell 2000', venue: 'CME', start: 2318, vol: 0.001, dp: 1, unit: 'pts', keywords: ['russell', 'small caps'] },
  { sym: 'CL1!', name: 'Crude Oil WTI', venue: 'NYMEX', start: 70.4, vol: 0.0015, dp: 2, unit: 'USD', keywords: ['crude', 'oil', 'wti'] },
  { sym: 'GC1!', name: 'Gold', venue: 'COMEX', start: 2655, vol: 0.0008, dp: 1, unit: 'USD', keywords: ['gold', 'xau'] },
  { sym: 'HG1!', name: 'Copper', venue: 'COMEX', start: 4.12, vol: 0.0012, dp: 4, unit: 'USD', keywords: ['copper'] },
  { sym: 'BTC', name: 'Bitcoin', venue: 'CME', start: 101_250, vol: 0.0018, dp: 0, unit: 'USD', keywords: ['bitcoin', 'crypto'] },
  { sym: 'ZN1!', name: '10-Year T-Note', venue: 'CBOT', start: 109.7, vol: 0.0003, dp: 3, unit: 'pts', keywords: ['treasury', 'note', 'bond'] },
  { sym: '6E1!', name: 'Euro FX', venue: 'CME', start: 1.0482, vol: 0.0004, dp: 4, unit: 'USD', keywords: ['euro', 'fx'] },
];

export const MACRO                        = [
  { sym: 'US02Y', name: 'US 2-Year Yield', venue: 'TVC', start: 4.24, vol: 0.0012, dp: 3, unit: '%', keywords: ['two year', 'yield', 'treasury'] },
  { sym: 'US10Y', name: 'US 10-Year Yield', venue: 'TVC', start: 4.52, vol: 0.001, dp: 3, unit: '%', keywords: ['ten year', 'yield', 'treasury'] },
  { sym: 'US30Y', name: 'US 30-Year Yield', venue: 'TVC', start: 4.71, vol: 0.0009, dp: 3, unit: '%', keywords: ['thirty year', 'long bond'] },
  { sym: 'DXY', name: 'US Dollar Index', venue: 'ICE', start: 108.2, vol: 0.0004, dp: 2, unit: 'pts', keywords: ['dollar', 'usd index'] },
  { sym: 'EURUSD', name: 'Euro / US Dollar', venue: 'FX', start: 1.0476, vol: 0.0004, dp: 4, unit: '', keywords: ['euro', 'fx'] },
  { sym: 'USDJPY', name: 'US Dollar / Yen', venue: 'FX', start: 156.4, vol: 0.0005, dp: 2, unit: '', keywords: ['yen', 'fx'] },
  { sym: 'HYG', name: 'High Yield Corp Bond ETF', venue: 'ARCA', start: 79.1, vol: 0.0004, dp: 2, unit: 'USD', keywords: ['high yield', 'credit'] },
  { sym: 'VIX', name: 'CBOE Volatility Index', venue: 'CBOE', start: 16.8, vol: 0.004, dp: 2, unit: 'pts', keywords: ['volatility', 'fear'] },
];

export const EQUITIES                        = [
  ['NVDA', 'NVIDIA', 'NASDAQ', 134.2], ['AAPL', 'Apple', 'NASDAQ', 248.1], ['MSFT', 'Microsoft', 'NASDAQ', 437.4], ['AMZN', 'Amazon', 'NASDAQ', 224.9],
  ['META', 'Meta Platforms', 'NASDAQ', 597.3], ['GOOGL', 'Alphabet A', 'NASDAQ', 190.2], ['TSLA', 'Tesla', 'NASDAQ', 436.2], ['AVGO', 'Broadcom', 'NASDAQ', 220.8],
  ['JPM', 'JPMorgan Chase', 'NYSE', 238.5], ['XOM', 'Exxon Mobil', 'NYSE', 106.9], ['LLY', 'Eli Lilly', 'NYSE', 772.1], ['UNH', 'UnitedHealth', 'NYSE', 503.6],
  ['NFLX', 'Netflix', 'NASDAQ', 902.4], ['AMD', 'Advanced Micro Devices', 'NASDAQ', 124.6], ['COST', 'Costco', 'NASDAQ', 948.0], ['SPY', 'SPDR S&P 500 ETF', 'ARCA', 604.3],
  ['QQQ', 'Invesco QQQ', 'NASDAQ', 529.9], ['TLT', 'iShares 20+ Year Treasury', 'NASDAQ', 88.1], ['GLD', 'SPDR Gold Shares', 'ARCA', 243.7], ['SMH', 'VanEck Semiconductor ETF', 'NASDAQ', 245.3],
].map(([sym, name, venue, start]) => ({ sym: sym          , name: name          , venue: venue          , start: start          , vol: 0.0012, dp: 2, unit: 'USD', keywords: [(name          ).toLowerCase()] }));

const ALL = [...FUTURES, ...MACRO, ...EQUITIES];

/** Start prices registered by tables (screener rows), so a chart opened from a row starts at that row's last. */
const startHints = new Map                ();
export function hintStart(sym        , last        )       {
  startHints.set(sym, last);
}

/** FNV-1a, so a symbol always maps to the same seed. */
export function hashSeed(s        )         {
  let h = 0x811c9dc5;
  for (let i = 0; i < s.length; i++) {
    h ^= s.charCodeAt(i);
    h = Math.imul(h, 0x01000193) >>> 0;
  }
  return h;
}

/** A known instrument, or a synthetic one (screener symbols) with a stable start price. */
export function instrument(sym        , hintStart         )             {
  const known = ALL.find((i) => i.sym === sym);
  if (known) return known;
  const start = hintStart ?? startHints.get(sym) ?? 20 +(hashSeed(sym) % 3800) / 10;
  return { sym, name: sym, venue: 'NASDAQ', start, vol: 0.0014, dp: 2, unit: 'USD', keywords: [] };
}

const barCache = new Map                    ();

/** n bars of `intervalMin` minutes ending at END_MS for a symbol; cached and deterministic. */
export function barsFor(sym        , intervalMin = 5, n = 1200, hintStart         )             {
  const key = `${sym}|${intervalMin}|${n}`;
  let s = barCache.get(key);
  if (!s) {
    const ins = instrument(sym, hintStart);
    // Wider intervals need wider steps so a 1h chart is not a flat line.
    const vol = ins.vol * Math.sqrt(intervalMin / 5) * 1.6;
    s = syntheticBars(n, { seed: hashSeed(sym) ^ (intervalMin * 7919), intervalMs: intervalMin * MINUTE, endMs: END_MS, start: ins.start, vol });
    barCache.set(key, s);
  }
  return s;
}

/** One watchlist quote row computed from the symbol's 5m bars (last 78 bars = one session). */
export function quoteRow(ins            )      {
  const s = barsFor(ins.sym, 5, 1200);
  const n = s.c.length;
  const last = s.c[n - 1] ;
  const prev = s.c[n - 79] ;
  let hi = -Infinity;
  let lo = Infinity;
  let vol = 0;
  for (let i = n - 78; i < n; i++) {
    hi = Math.max(hi, s.h[i] );
    lo = Math.min(lo, s.l[i] );
    vol += s.v [i] ;
  }
  const r = rng(hashSeed(ins.sym) ^ 17);
  const round = (v        ) => Number(v.toFixed(ins.dp));
  return {
    sym: ins.sym,
    last: round(last),
    chg: round(last - prev),
    chgPct: Number((((last - prev) / prev) * 100).toFixed(2)),
    high: round(hi),
    low: round(lo),
    range: round(hi - lo),
    vol: Math.round(vol * (4 + r() * 20)) / 1000,
    // One null per list so the em dash rendering is visible.
    w52: ins.sym === 'BTC' || ins.sym === 'VIX' ? null : Number(((r() - 0.3) * 30).toFixed(2)),
  };
}

export function watchColumns(dp = 2)              {
  return [
    { key: 'sym', label: 'Symbol', type: 'string', ch: 8 },
    { key: 'last', label: 'Last', type: 'number', dp, ch: 10 },
    { key: 'chg', label: 'Chg', type: 'number', dp, delta: true, ch: 9 },
    { key: 'chgPct', label: 'Chg %', type: 'number', dp: 2, unit: '%', delta: true, ch: 8 },
    { key: 'high', label: 'High', type: 'number', dp, ch: 10 },
    { key: 'low', label: 'Low', type: 'number', dp, ch: 10 },
    { key: 'range', label: 'Range', type: 'number', dp, ch: 8 },
    { key: 'vol', label: 'Vol', type: 'number', dp: 1, unit: 'K', ch: 8 },
    { key: 'w52', label: '52W %', type: 'number', dp: 2, unit: '%', delta: true, ch: 8 },
  ];
}

export function watchTable(list                       , name        )            {
  return { name, columns: watchColumns(2), rows: list.map(quoteRow) };
}

/** The 8 symbols of the correlation matrix (monitor m1). */
export const MATRIX_SYMS = ['ES1!', 'NQ1!', 'YM1!', 'RTY1!', 'CL1!', 'GC1!', 'HG1!', 'BTC']         ;

/**
 * 8×8 Pearson correlation of 250 synthetic daily returns built from a common equity factor,
 * a commodity factor and noise, so the matrix has believable structure (equity block high,
 * gold low or negative). Values are rounded to 2 dp; the diagonal is exactly 1.
 */
export function correlationMatrix()             {
  const r = rng(424242);
  const gauss = () => {
    const u = Math.max(1e-9, r());
    const v = r();
    return Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * v);
  };
  // [equity beta, commodity beta, noise]
  const load                                           = {
    'ES1!': [1.0, 0.1, 0.25], 'NQ1!': [1.15, 0.0, 0.4], 'YM1!': [0.85, 0.15, 0.35], 'RTY1!': [1.05, 0.2, 0.7],
    'CL1!': [0.25, 1.0, 0.9], 'GC1!': [-0.15, 0.45, 0.8], 'HG1!': [0.35, 0.8, 0.7], 'BTC': [0.6, 0.05, 1.6],
  };
  const days = 250;
  const rets = MATRIX_SYMS.map(() => new Float64Array(days));
  for (let d = 0; d < days; d++) {
    const eq = gauss();
    const cm = gauss();
    MATRIX_SYMS.forEach((s, i) => {
      const [a, b, c] = load[s] ;
      rets[i] [d] = a * eq + b * cm + c * gauss();
    });
  }
  const mean = (x              ) => x.reduce((p, v) => p + v, 0) / x.length;
  const out             = [];
  for (let i = 0; i < MATRIX_SYMS.length; i++) {
    out.push([]);
    for (let j = 0; j < MATRIX_SYMS.length; j++) {
      if (i === j) {
        out[i] .push(1);
        continue;
      }
      const x = rets[i] ;
      const y = rets[j] ;
      const mx = mean(x);
      const my = mean(y);
      let sxy = 0;
      let sxx = 0;
      let syy = 0;
      for (let k = 0; k < days; k++) {
        sxy += (x[k]  - mx) * (y[k]  - my);
        sxx += (x[k]  - mx) ** 2;
        syy += (y[k]  - my) ** 2;
      }
      out[i] .push(Number((sxy / Math.sqrt(sxx * syy)).toFixed(2)));
    }
  }
  return out;
}

/** The screener universe: ≥ 2,000 rows from app/synthetic.ts (fixed seed). */
export function screenerUniverse(n = 2400)            {
  return screenerTable(n, 20261218);
}

/** Yield curve tenors (years) and today vs one week ago, in percent. */
export const TENORS = ['1M', '3M', '6M', '1Y', '2Y', '3Y', '5Y', '7Y', '10Y', '20Y', '30Y']         ;
export function yieldCurves()                                         {
  const today = [4.31, 4.33, 4.29, 4.18, 4.24, 4.27, 4.38, 4.47, 4.52, 4.78, 4.71];
  const r = rng(99);
  const weekAgo = today.map((v, i) => Number((v - 0.04 - (i > 6 ? 0.06 : 0.01) + (r() - 0.5) * 0.03).toFixed(3)));
  return { today, weekAgo };
}

/** The wire: 4-column dense table (Time | Instrument | Headline | Provider). */
export function wireTable()            {
  const items                                          = [
    ['20:58', 'ES1!', 'S&P futures hold +0.4 pts into the close as breadth narrows', 'Wire A'],
    ['20:51', 'US10Y', 'Treasury 10-year yield edges up 2.1 bps after auction tail', 'Wire B'],
    ['20:44', 'CL1!', 'Crude extends loss as inventories build for a third week', 'Wire A'],
    ['20:37', 'NQ1!', 'Semiconductor index leads Nasdaq futures higher late session', 'Wire C'],
    ['20:30', 'DXY', 'Dollar index steady near session high; yen weakens past 156', 'Wire B'],
    ['20:22', 'GC1!', 'Gold slips 6.2 pts as real yields firm', 'Wire A'],
    ['20:15', 'VIX', 'Volatility index falls below 17 for the first time this week', 'Wire C'],
    ['20:03', 'HG1!', 'Copper flat; traders await China industrial data', 'Wire B'],
    ['19:56', 'BTC', 'Bitcoin futures basis widens to 11% annualised', 'Wire A'],
    ['19:41', 'RTY1!', 'Small caps lag as two-year yield holds above 4.2%', 'Wire C'],
    ['19:30', 'US02Y', 'Fed funds futures price 18 bps of cuts by March', 'Wire B'],
    ['19:12', 'YM1!', 'Dow futures trade 120 pts off the high on index rebalance flows', 'Wire A'],
    ['18:58', 'EURUSD', 'Euro holds 1.047 support after ECB speakers', 'Wire C'],
    ['18:40', 'HYG', 'High-yield spreads tighten 4 bps; new issue calendar light', 'Wire B'],
  ];
  return {
    name: 'wire',
    columns: [
      { key: 'time', label: 'Time', type: 'string', ch: 6 },
      { key: 'sym', label: 'Instrument', type: 'string', ch: 8 },
      { key: 'headline', label: 'Headline', type: 'string', ch: 60 },
      { key: 'provider', label: 'Provider', type: 'string', ch: 8 },
    ],
    rows: items.map(([time, sym, headline, provider]) => ({ time, sym, headline, provider })),
  };
}

                              
             
                                                 
                
                               
                
 

/** ≥ 40 palette items across all four kinds (tickers first, as the ranker's tie order). */
export function paletteItems()                {
  const tickers                = [...FUTURES, ...MACRO, ...EQUITIES].map((i) => ({ id: i.sym, kind: 'ticker', label: i.sym, keywords: [i.name, ...i.keywords], hint: `${i.name} · ${i.venue}` }));
  const views                = [
    ['view:screener', 'Screener', 'screener.html'], ['view:monitor', 'Monitor', 'monitor.html'], ['view:chart', 'Chart deep-dive', 'chart.html'],
    ['view:matrix', 'Correlation matrix', 'pane kind'], ['view:yield', 'Yield curves', 'pane kind'], ['view:wire', 'News wire', 'pane kind'],
    ['view:journal', 'Journal', 'review density'], ['view:calendar', 'Earnings calendar', 'review density'], ['view:metrics', 'Metrics card', 'drawer'],
  ].map(([id, label, hint]) => ({ id: id , kind: 'view'         , label: label , hint: hint  }));
  const layouts                = [
    ['monitor-2x2', 'Monitor 2×2'], ['screener-chart', 'Screener + chart'], ['chart-deep', 'Chart deep-dive'], ['chart-2x2', 'Chart 2×2'], ['macro-board', 'Macro board'], ['saved:asia-open', 'Asia open (saved)'],
  ].map(([id, label]) => ({ id: id , kind: 'layout'         , label: label , hint: id .startsWith('saved:') ? 'layout:asia-open' : 'preset' }));
  const commands                = [
    ['cmd:link-a', 'Link pane → A', 'Alt 1'], ['cmd:link-b', 'Link pane → B', 'Alt 2'], ['cmd:link-c', 'Link pane → C', 'Alt 3'], ['cmd:link-d', 'Link pane → D', 'Alt 4'],
    ['cmd:unlink', 'Unlink pane', 'Alt 0'], ['cmd:cycle-group', 'Cycle link group', 'Alt L'], ['cmd:density', 'Cycle pane density', 'Alt D'],
    ['cmd:key-level', 'Drop key level at crosshair', 'Alt H'], ['cmd:alert', 'Create alert at crosshair', 'Alt A'], ['cmd:drawer', 'Toggle drawer', ']'],
    ['cmd:rail', 'Toggle rail', '['], ['cmd:save', 'Save layout…', '⌘⇧S'], ['cmd:crosshair-lock', 'Lock crosshair', 'Space'], ['cmd:reset-zoom', 'Reset chart zoom', 'dbl-click axis'],
  ].map(([id, label, hint]) => ({ id: id , kind: 'command'         , label: label , hint: hint  }));
  return [...tickers, ...views, ...layouts, ...commands];
}

/** Points-only journal stats for the chart page metrics card (DESIGN §1.6: never currency). */
export const SETUP_STATS = { setup: 'ORB long', trades: 38, winPct: 55.3, expectancyR: 0.42, avgWinPts: 9.75, avgLossPts: -6.25, maxDdPts: -21.5 };
