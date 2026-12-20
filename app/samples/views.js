/**
 * Pane mounters shared by the sample pages, one per PaneKind. Each fills `pane.body`, joins the
 * link channels the publish/subscribe matrix gives its kind (DESIGN §7.2), and returns hooks.
 *
 *   watchlist  publishes symbol on row select / ↑↓ Enter; subscribes symbol (highlight + scroll only)
 *   matrix     publishes the row symbol (Shift-click: column); subscribes symbol (highlight)
 *   chart      publishes and subscribes symbol, interval, crosshair
 *   screener   like watchlist, plus local sort/filter through the worker pool (zero network)
 *   wire       subscribes symbol as a filter; interval muted
 *   yield      static curve pair (series-1 today, series-6 dashed one week ago)
 *   journal    review density, points/R only
 */
import { mountChart, tfLabel,                } from './chart-view.js';
import { correlationMatrix, FUTURES, hintStart, MACRO, MATRIX_SYMS, TENORS, watchTable, wireTable, yieldCurves } from './data.js';
import { chipRow, nextFrame,                                                                                         } from './kit.js';
import { el, fw, TC, tok, tokPx } from './fw.js';
import { journalTable } from '../synthetic.js';
                                                                         

                              
                                
                       
                       
                                                    
                               
                                                                    
  

function table(host             , data           )          {
  const t = document.createElement('tc-table')           ;
  host.append(t);
  t.columns = [...data.columns];
  t.rows = data.rows;
  return t;
}

/** Highlights a row by key without emitting (subscribers never re-publish). */
function highlight(t         , col        , value        )          {
  if (t.selectByKey) return t.selectByKey(col, value);
  const i = t.rows.findIndex((r) => r[col] === value);
  if (i >= 0) t.scrollToRow(i);
  return i >= 0;
}

const sub = (page      , id        , channel        , cb                                  ) => page.bus.subscribe(id, channel, cb);

// ── Watchlist ────────────────────────────────────────────────────────────────

export function mountWatchlist({ id, pane, props, page }          )             {
  const macro = props.universe === 'macro';
  const data = watchTable(macro ? MACRO : FUTURES, macro ? 'macro' : 'futures');
  pane.setAttribute('label', macro ? 'Macro · rates · FX' : 'Futures');
  pane.body.classList.add('sp-fill');
  const t = table(pane.body, data);
  let current                = null;
  let receiving = false;
  t.addEventListener('tc-row-select', (e) => {
    if (receiving) return;
    const sym = String((e                             ).detail.row.sym);
    current = sym;
    const n = page.bus.publish('symbol', sym, id);
    page.setTopSymbol(sym, String(data.rows.find((r) => r.sym === sym)?.last ?? ''));
    page.log(`${id} publishes ${sym} → ${n ? `${n} pane${n === 1 ? '' : 's'} in ${page.bus.groupOf(id) ?? '—'}` : 'nobody (no other pane in its group)'}`);
  });
  const show = (sym        ) => {
    receiving = true;
    if (highlight(t, 'sym', sym)) current = sym;
    receiving = false;
  };
  const off = sub(page, id, 'symbol', ((sym        ) => {
    show(sym);
    pane.flashLink?.();
  })         );
  return { onSymbol: show, symbol: () => current, destroy: off };
}

// ── Correlation matrix ───────────────────────────────────────────────────────

export function mountMatrix({ id, pane, page }          )             {
  pane.setAttribute('label', 'Correlation · 250D returns');
  const labels = [...MATRIX_SYMS];
  const m = document.createElement('tc-heat-matrix')                   
                     
                       
                             
                                      
   ;
  pane.body.classList.add('sp-fill', 'sp-matrix-host');
  pane.body.append(m);
  m.labels = labels;
  m.values = correlationMatrix();
  m.domain = [-1, 1];
  m.addEventListener('tc-row-select', (e) => {
    const sym = String((e                                            ).detail.row.symbol);
    m.highlight(sym);
    const n = page.bus.publish('symbol', sym, id);
    page.setTopSymbol(sym);
    page.log(`${id} publishes ${sym} (${n} linked)`);
  });
  let current                = null;
  const show = (sym        ) => {
    current = labels.includes(sym) ? sym : null;
    m.highlight(current);
  };
  const off = sub(page, id, 'symbol', ((sym        ) => {
    show(sym);
    pane.flashLink?.();
  })         );
  // Legend under the grid: the single-hue --heat-* ramp, low to high.
  const legend = el('div', 'sp-heat-legend mono');
  legend.append(el('span', '', '−1.00'));
  for (let i = 0; i <= 5; i++) {
    const sw = el('span', `sp-heat-swatch sp-heat-${i}`);
    legend.append(sw);
  }
  legend.append(el('span', '', '+1.00'), el('span', 'sp-heat-legend__note', 'click a row: link · ⇧ click: column'));
  pane.body.append(legend);
  return { onSymbol: show, symbol: () => current, destroy: off };
}

// ── Chart ────────────────────────────────────────────────────────────────────

const INTERVALS                          = [['1m', 1], ['5m', 5], ['15m', 15], ['1h', 60], ['4h', 240]];

export function mountChartPane(ctx          , extra                                            = {})                                    {
  const { id, pane, props, page } = ctx;
  const live = pane.getAttribute('data-live') === 'true' || props.live === true;
  let setChip                      = () => {};
  const chart = mountChart({
    pane,
    id,
    bus: page.bus,
    symbol: String(props.symbol ?? 'ES1!'),
    intervalMin: Number(props.interval ?? 5),
    rsi: props.indicators === 'rsi',
    live,
    compute: page.compute,
    marks: 'auto',
    ...extra,
    onChange: (v) => {
      setChip(tfLabel(v.intervalMin));
      pane.flashLink?.();
      if (page.activeId() === id) page.setTopSymbol(v.symbol);
      extra.onChange?.(v);
    },
  });
  const chips = el('span', 'sp-tf-chips');
  pane.controls.append(chips);
  setChip = chipRow(chips, INTERVALS.map(([l]) => l), tfLabel(chart.intervalMin), (v) => {
    const min = INTERVALS.find(([l]) => l === v) [1];
    chart.setInterval(min);
    const tf = TC.parseTimeframe(v);
    const n = tf ? page.bus.publish('interval', tf, id) : 0;
    page.log(`${id} interval ${v} (${n} linked)`);
  }, (v) => `Interval ${v} (type ${v.replace(/\D/g, '')} to open the palette)`);
  return {
    chart,
    onSymbol: (s) => chart.setSymbol(s),
    onInterval: (tf) => {
      const mult                         = { m: 1, h: 60, D: 1440 };
      if (mult[tf.unit]) chart.setInterval(tf.n * mult[tf.unit] );
    },
    focusPrice: () => chart.focusPrice(),
    addKeyLevel: (p) => chart.addKeyLevel(p),
    resetView: () => chart.resetView(),
    symbol: () => chart.symbol,
    destroy: () => chart.destroy(),
  };
}

// ── Wire (4-column dense table, symbol filter) ───────────────────────────────

export function mountWire({ id, pane, page }          )             {
  pane.setAttribute('label', 'Wire');
  const data = wireTable();
  pane.body.classList.add('sp-fill', 'sp-col');
  const bar = el('div', 'sp-filterbar');
  const status = el('span', 'sp-filterbar__text', 'All instruments');
  const clear = el('button', 'tc-btn sp-filterbar__clear', 'Clear');
  clear.type = 'button';
  clear.hidden = true;
  bar.append(status, clear);
  const host = el('div', 'sp-grow');
  pane.body.append(bar, host);
  const t = table(host, data);
  const apply = (sym               ) => {
    const rows = sym ? data.rows.filter((r) => r.sym === sym) : data.rows;
    t.rows = rows;
    t.total = rows.length;
    status.textContent = sym ? `Filtered by ${sym} · ${rows.length} of ${data.rows.length}` : `All instruments · ${data.rows.length}`;
    clear.hidden = !sym;
  };
  clear.addEventListener('click', () => apply(null));
  apply(null);
  const off = sub(page, id, 'symbol', ((sym        ) => {
    apply(sym);
    pane.flashLink?.();
  })         );
  return { onSymbol: apply, destroy: off };
}

// ── Yield curves (canvas, static) ────────────────────────────────────────────

export function mountYield({ pane }          )             {
  pane.setAttribute('label', 'US Treasury curve · today vs 1W');
  pane.body.classList.add('sp-chart');
  const { today, weekAgo } = yieldCurves();
  const surface = new TC.RenderSurface(pane.body, { onResize: () => draw() });
  function draw()       {
    const { ctx, width: W, height: H } = surface;
    if (!W || !H) return;
    const mono = tok('--font-mono');
    const axisPx = tokPx('--text-axis') || 11;
    const padL = 12;
    const padR = 56;
    const padT = 28;
    const padB = 22;
    const lo = Math.min(...today, ...weekAgo) - 0.05;
    const hi = Math.max(...today, ...weekAgo) + 0.05;
    const x = (i        ) => padL + (i / (TENORS.length - 1)) * (W - padL - padR);
    const y = (v        ) => padT + ((hi - v) / (hi - lo)) * (H - padT - padB);
    surface.clear();
    ctx.fillStyle = tok('--surface-0');
    ctx.fillRect(0, 0, W, H);
    ctx.strokeStyle = tok('--chart-grid');
    ctx.lineWidth = 1;
    ctx.beginPath();
    const ticks           = TC.niceTicks(lo, hi, 5);
    for (const v of ticks) {
      ctx.moveTo(padL, surface.crisp(y(v)));
      ctx.lineTo(W - padR, surface.crisp(y(v)));
    }
    ctx.stroke();
    ctx.fillStyle = tok('--text-axis-color');
    ctx.font = `${axisPx}px ${mono}`;
    ctx.textBaseline = 'middle';
    ctx.textAlign = 'right';
    for (const v of ticks) ctx.fillText(`${v.toFixed(2)}`, W - 8, y(v));
    ctx.textAlign = 'center';
    TENORS.forEach((t, i) => ctx.fillText(t, x(i), H - padB / 2));
    const line = (vals          , n       ) => {
      const st = TC.SERIES_STYLES[n];
      ctx.strokeStyle = tok(`--series-${n}`);
      ctx.lineWidth = st.width;
      ctx.setLineDash([...st.dash]);
      ctx.beginPath();
      vals.forEach((v, i) => (i ? ctx.lineTo(x(i), y(v)) : ctx.moveTo(x(i), y(v))));
      ctx.stroke();
      ctx.setLineDash([]);
      for (let i = 0; i < vals.length; i++) {
        ctx.beginPath();
        ctx.arc(x(i), y(vals[i] ), 2.5, 0, Math.PI * 2);
        if (st.node === 'filled') {
          ctx.fillStyle = tok(`--series-${n}`);
          ctx.fill();
        } else {
          ctx.fillStyle = tok('--surface-0');
          ctx.fill();
          ctx.stroke();
        }
      }
    };
    line(weekAgo, 6);
    line(today, 1);
    // Legend (line 1 of the pane, HUD style): series swatch + label; values in mono.
    ctx.textAlign = 'left';
    ctx.font = `${axisPx}px ${mono}`;
    ctx.fillStyle = tok('--series-1');
    ctx.fillRect(padL, 12, 14, 2);
    ctx.fillStyle = tok('--text-secondary');
    ctx.fillText(`Today  10Y ${today[8] .toFixed(3)}%  2s10s ${((today[8]  - today[4] ) * 100).toFixed(1)} bps`, padL + 20, 13);
    ctx.strokeStyle = tok('--series-6');
    ctx.setLineDash([4, 3]);
    ctx.beginPath();
    ctx.moveTo(W * 0.62, 13);
    ctx.lineTo(W * 0.62 + 14, 13);
    ctx.stroke();
    ctx.setLineDash([]);
    ctx.fillText('1W ago', W * 0.62 + 20, 13);
  }
  return { destroy: () => surface.destroy() };
}

// ── Journal (review density; points and R only) ──────────────────────────────

export function mountJournal({ pane }          )             {
  pane.setAttribute('label', 'Journal · ORB / VWAP setups');
  if (!pane.hasAttribute('data-density')) pane.setAttribute('data-density', 'review');
  pane.body.classList.add('sp-fill');
  const t = table(pane.body, journalTable(240, 11));
  t.total = 240;
  return {};
}

// ── Screener (3-tier header, ≥ 2,000 rows, local sort/filter via the worker pool) ──

                                                        

                                                    
                                                          
                                                       
                                           
 

export function mountScreener({ id, pane, page }          , universe           )                 {
  pane.setAttribute('label', 'Screener · US equities');
  pane.body.classList.add('sp-fill', 'sp-col');
  for (const r of universe.rows) hintStart(String(r.sym), Number(r.last));

  const COLSETS                           = {
    Overview: ['sym', 'venue', 'sector', 'last', 'chg', 'chgPct', 'vol', 'relVol', 'rsi', 'perfW'],
    Performance: ['sym', 'last', 'chgPct', 'perfW', 'perfM', 'dist52H', 'atrPct', 'beta'],
    Technicals: ['sym', 'last', 'rsi', 'relVol', 'atrPct', 'beta', 'dist52H', 'chgPct'],
    Fundamentals: ['sym', 'sector', 'venue', 'last', 'pe', 'revYoY', 'beta', 'perfM'],
  };
  const FILTERS                                                = {
    price: { label: 'Last > 10', pred: { col: 'last', op: 'gt', value: 10 } },
    chg: { label: 'Chg % > 2', pred: { col: 'chgPct', op: 'gt', value: 2 } },
    relvol: { label: 'Rel Vol > 1.5', pred: { col: 'relVol', op: 'gt', value: 1.5 } },
    rsi: { label: 'RSI 14 < 30', pred: { col: 'rsi', op: 'lt', value: 30 } },
    tech: { label: 'Sector · Technology', pred: { col: 'sector', op: 'eq', value: 'Technology' } },
    nasdaq: { label: 'Venue · NASDAQ', pred: { col: 'venue', op: 'eq', value: 'NASDAQ' } },
  };
  const PRESETS                                                                                    = {
    All: { filters: [], sort: { col: 'vol', dir: 'desc' } },
    Momentum: { filters: ['price', 'chg', 'relvol'], sort: { col: 'chgPct', dir: 'desc' } },
    Oversold: { filters: ['price', 'rsi'], sort: { col: 'rsi', dir: 'asc' } },
    'Unusual volume': { filters: ['relvol'], sort: { col: 'relVol', dir: 'desc' } },
    'Near 52W high': { filters: ['price'], sort: { col: 'dist52H', dir: 'desc' } },
  };

  const on = new Set        (PRESETS.Momentum .filters);
  let orderBy = PRESETS.Momentum .sort;
  let colset = 'Overview';
  let current                = null;

  // Tier 1: preset tabs · Tier 2: filter pills · Tier 3: column-set tabs.
  const tiers = el('div', 'sp-tiers');
  const t1 = el('div', 'sp-tier');
  t1.append(el('span', 'sp-tier__label', 'Preset'));
  const t1chips = el('span', 'tc-chip-row');
  t1.append(t1chips);
  const t2 = el('div', 'sp-tier');
  t2.append(el('span', 'sp-tier__label', 'Filters'));
  const t2chips = el('span', 'tc-chip-row');
  t2.append(t2chips);
  const t3 = el('div', 'sp-tier');
  t3.append(el('span', 'sp-tier__label', 'Columns'));
  const t3chips = el('span', 'tc-chip-row');
  const meta = el('span', 'sp-tier__meta mono');
  t3.append(t3chips, meta);
  tiers.append(t1, t2, t3);
  const host = el('div', 'sp-grow');
  pane.body.append(tiers, host);
  const t = document.createElement('tc-table')           ;
  host.append(t);

  const filterChips = new Map                                             ();
  for (const [k, f] of Object.entries(FILTERS)) {
    const c = document.createElement('tc-chip')                                       ;
    c.setAttribute('toggle', '');
    c.dataset.id = k;
    c.textContent = f.label;
    c.selected = on.has(k);
    c.addEventListener('change', () => void api.setFilter(k, c.selected));
    t2chips.append(c);
    filterChips.set(k, c);
  }
  const setPresetChip = chipRow(t1chips, Object.keys(PRESETS), 'Momentum', (v) => void api.setPreset(v));
  chipRow(t3chips, Object.keys(COLSETS), colset, (v) => {
    colset = v;
    void run('Column set');
  });

  let seq = 0;
  async function run(label        )                  {
    const my = ++seq;
    const keep = new Set(COLSETS[colset]);
    const where = [...on].map((k) => FILTERS[k] .pred);
    const t0 = performance.now();
    const job = page.pool.submit({
      kind: 'table.query',
      label: `Screener · ${label}`,
      input: { table: universe, query: { table: universe.name, where, orderBy: [orderBy] } },
    });
    const frame = (await page.ledger.withLocalZone('screener', () => job.result))                                  ;
    if (my !== seq) return frame.total;
    t.columns = universe.columns.filter((c) => keep.has(c.key));
    t.rows = frame.rows;
    t.total = frame.total;
    t.sort = orderBy;
    meta.textContent = `${TC.fmtCount(frame.total)} of ${TC.fmtCount(universe.rows.length)} · local ${Math.max(1, Math.round(performance.now() - t0))} ms · 0 requests`;
    if (current) highlight(t, 'sym', current);
    return frame.total;
  }

  t.addEventListener('tc-sort', (e) => {
    orderBy = (e                                                     ).detail;
    void run(`Sort ${orderBy.col}`);
  });
  let receiving = false;
  t.addEventListener('tc-row-select', (e) => {
    if (receiving) return;
    const row = (e                             ).detail.row;
    current = String(row.sym);
    const n = page.bus.publish('symbol', current, id);
    page.setTopSymbol(current, `${row.sector} · ${row.venue}`);
    page.log(`${id} publishes ${current} (${n} linked)`);
  });
  const off = sub(page, id, 'symbol', ((sym        ) => {
    receiving = true;
    if (highlight(t, 'sym', sym)) current = sym;
    receiving = false;
    pane.flashLink?.();
  })         );

  const api                 = {
    sort(col, dir) {
      orderBy = { col, dir };
      return run(`Sort ${col}`);
    },
    setFilter(key, value) {
      if (value) on.add(key);
      else on.delete(key);
      filterChips.get(key) .selected = value;
      return run(`Filter ${FILTERS[key] .label}`);
    },
    async setPreset(name) {
      const p = PRESETS[name] ;
      setPresetChip(name);
      on.clear();
      for (const f of p.filters) on.add(f);
      for (const [k, c] of filterChips) c.selected = on.has(k);
      orderBy = p.sort;
      // A deliberately slow local job (≥ 400ms) so the status-strip pill is visible (DESIGN §2).
      await page.pool.submit({ kind: 'demo.sleep', label: `Rebuild preset · ${name}`, input: { ms: 450, steps: 10 } }).result.catch(() => undefined);
      return run(`Preset ${name}`);
    },
    onSymbol: (sym) => {
      receiving = true;
      current = sym;
      highlight(t, 'sym', sym);
      receiving = false;
    },
    symbol: () => current,
    destroy: off,
  };
  void run('Momentum');
  return api;
}

// ── Page presets ─────────────────────────────────────────────────────────────

/** The monitor-2x2 mounters (monitor.html and palette.html). */
export function monitorMounters()                                     {
  return {
    watchlist: mountWatchlist,
    matrix: mountMatrix,
    chart: (ctx) => mountChartPane(ctx, { barPx: 6, bars: 900 }),
  };
}

/** Publishes from w1 (group A) and w2 (group B) and checks who followed, then restores ES1!. */
export async function linkProof(page      )                        {
  const chartSym = () => page.handles.get('c1')?.symbol?.() ?? null;
  const matrixSym = () => page.handles.get('m1')?.symbol?.() ?? null;
  const before = chartSym();
  page.bus.publish('symbol', 'NQ1!', 'w1');
  await nextFrame();
  const c = chartSym();
  const m = matrixSym();
  page.bus.publish('symbol', 'US10Y', 'w2');
  await nextFrame();
  const c2 = chartSym();
  if (before) page.bus.publish('symbol', before, 'w1');
  await nextFrame();
  return [
    { id: 'link-group-a-follows', pass: c === 'NQ1!' && m === 'NQ1!', detail: `w1 publishes NQ1!: c1 shows ${c}, m1 highlights ${m}` },
    { id: 'link-group-b-isolated', pass: c2 === 'NQ1!', detail: `w2 (group B) publishes US10Y: c1 still shows ${c2}` },
  ];
}

// ── Metrics card (drawer, group A): subscribes symbol, interval and crosshair ──

export function mountMetrics(host             , page      , chart                        , id = 'd1')             {
  page.bus.join(id, 'A');
  const card = el('section', 'sp-metrics');
  host.append(card);
  let hoverT                = null;

  function row(k        , v        , unit = '', cls = '')              {
    const r = el('div', 'sp-metrics__row');
    const val = el('span', `sp-metrics__v num mono ${cls}`.trim(), v);
    r.append(el('span', 'sp-metrics__k', k), val);
    if (unit) r.append(el('span', 'unit', unit));
    return r;
  }
  function delta(k        , v        , unit        , dp = 2)              {
    const d = TC.fmtDelta(v, { dp });
    const r = row(k, d.text, unit, 'delta');
    r.querySelector('.delta') .setAttribute('data-dir', d.dir);
    return r;
  }

  function render()       {
    const c = chart();
    if (!c) return;
    const s = c.series;
    const n = s.c.length;
    let i = n - 1;
    if (hoverT !== null) {
      let lo = 0;
      let hi = n - 1;
      while (lo < hi) {
        const m = (lo + hi + 1) >> 1;
        if (s.t[m]  <= hoverT) lo = m;
        else hi = m - 1;
      }
      i = lo;
    }
    const dp = c.dp;
    const f = (v        ) => TC.fmtNum(v, { dp });
    // Session = the last 78 bars of 5m (6.5h); scaled for other intervals.
    const span = Math.max(2, Math.round((390 / c.intervalMin)));
    let hi = -Infinity;
    let lo = Infinity;
    for (let k = Math.max(0, n - span); k < n; k++) {
      hi = Math.max(hi, s.h[k] );
      lo = Math.min(lo, s.l[k] );
    }
    let atr = 0;
    for (let k = n - 14; k < n; k++) atr += Math.max(s.h[k]  - s.l[k] , Math.abs(s.h[k]  - s.c[k - 1] ), Math.abs(s.l[k]  - s.c[k - 1] ));
    atr /= 14;
    const key = c.keyLevels[0];
    const d = new Date(s.t[i] );
    const two = (x        ) => String(x).padStart(2, '0');

    const head = el('header', 'sp-metrics__head');
    head.append(el('span', 'sp-metrics__sym mono', c.symbol), el('span', 'sp-metrics__tf mono', `${tfLabel(c.intervalMin)} · group A`));
    const bar = el('div', 'sp-metrics__block');
    bar.append(
      el('h4', 'sp-metrics__h', hoverT === null ? 'Last bar' : `Bar at crosshair · ${two(d.getUTCMonth() + 1)}-${two(d.getUTCDate())} ${two(d.getUTCHours())}:${two(d.getUTCMinutes())} UTC`),
      row('Open', f(s.o[i] )),
      row('High', f(s.h[i] )),
      row('Low', f(s.l[i] )),
      row('Close', f(s.c[i] )),
      row('Range', f(s.h[i]  - s.l[i] ), 'pts'),
      delta('Body', s.c[i]  - s.o[i] , 'pts', dp),
    );
    const sess = el('div', 'sp-metrics__block');
    sess.append(
      el('h4', 'sp-metrics__h', 'Session'),
      row('High', f(hi)),
      row('Low', f(lo)),
      row('Range', f(hi - lo), 'pts'),
      row('ATR 14', f(atr), 'pts'),
      key === undefined ? row('To key level', '—', '', 'null') : delta('To key level', key - s.c[n - 1] , 'pts', dp),
    );
    const stats = { setup: 'ORB long', trades: 38, winPct: 55.3, expectancyR: 0.42, avgWin: 9.75, avgLoss: -6.25, maxDd: -21.5 };
    const perf = el('div', 'sp-metrics__block');
    perf.append(
      el('h4', 'sp-metrics__h', `Setup · ${stats.setup} · ${stats.trades} trades`),
      row('Win rate', stats.winPct.toFixed(1), '%'),
      delta('Expectancy', stats.expectancyR, 'R'),
      delta('Avg win', stats.avgWin, 'pts'),
      delta('Avg loss', stats.avgLoss, 'pts'),
      delta('Max drawdown', stats.maxDd, 'pts'),
    );
    card.replaceChildren(head, bar, sess, perf);
  }

  const offs = [
    page.bus.subscribe(id, 'crosshair', ((p                      ) => {
      hoverT = p ? p.t : null;
      render();
    })         ),
    page.bus.subscribe(id, 'symbol', (() => {
      hoverT = null;
      queueMicrotask(render);
    })         ),
    page.bus.subscribe(id, 'interval', (() => {
      hoverT = null;
      queueMicrotask(render);
    })         ),
  ];
  render();
  return () => {
    for (const f of offs) f();
    page.bus.leave(id);
    card.remove();
  };
}
