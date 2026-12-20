/**
 * The sample chart pane: "TradingView-clean in tokens" (DESIGN v2 §7.1).
 *
 *   ┌──────────────────────── plot ─────────────────────────┬ price axis ┐
 *   │ HUD line 1: SYMBOL · TF · venue  O H L C  ±delta       │  last tag   │
 *   │ HUD line 2: SMA 20 · RSI 14 · Vol (the legend)         │  key tag    │
 *   │        hollow-up / filled-down candles, SMA, key level │             │
 *   │ volume tints (bottom 18%)  E   M   D   J  (marks row)  │             │
 *   ├──────────── 1px hairline (computeStackRects gap) ──────┤             │
 *   │ RSI 14 sub-pane (shares the time axis)                 │  70 / 30    │
 *   ├────────────────────────────────────────────────────────┴─────────────┤
 *   │ time axis                                       DS badge            │
 *   └──────────────────────────────────────────────────────────────────────┘
 *
 * Viewport maths come from core/viewport.ts, stack geometry from core/chart-stack.ts, input from
 * dom/chart-controller.ts (attachChartControls). Colours are read from tokens only. Data motion
 * is 0ms: every redraw is immediate, one per animation frame at most.
 */
import { barsFor, instrument, MINUTE } from './data.js';
import { el, fw, TC, tok, tokPx } from './fw.js';
                                                           

                       
            
                              
                
 

                     
               
             
 

               
                                                                   
                                                                                                   
 

                               
                                                  
                                            
                                 
             
           
                 
                       
                
                                                                                     
                 
                
                     
                                    
                          
                                                                                                    
                 
                    
                                                                                                     
                                                                                                                     
                                                                                        
                                    
 

                            
                          
                               
                              
                      
                                        
                                                   
                                 
                                                                                       
                       
                                   
                             
                    
                  
 

const TIME_AXIS_H = 20;
const MARKS_H = 14;
const VOL_FRAC = 0.18;

export const tfLabel = (min        )         => (min >= 1440 ? `${min / 1440}D` : min >= 60 ? `${min / 60}h` : `${min}m`);

const two = (n        ) => String(n).padStart(2, '0');

export function mountChart(o              )            {
  const pxPerBar = fw                               ('pxPerBar');
  const pxAtBar = fw                                          ('pxAtBar');
  const snapToBar = fw                                                                ('snapToBar');
  const clampViewport = fw                                                          ('clampViewport');
  const fitViewport = fw                                                                                ('fitViewport');
  const yRange = fw                                                                                                                      ('yRange');
  const computeStackRects = fw                                                                                                                 ('computeStackRects');
  const attachChartControls = fw                                            ('attachChartControls');

  const { pane, id, bus, live = false, smaPeriod = 20, minBarPx = 3 } = o;
  const body = pane.body;
  const nBars = o.bars ?? 900;
  let symbol = o.symbol;
  let intervalMin = o.intervalMin ?? 5;
  let ins = instrument(symbol);
  let s             = barsFor(symbol, intervalMin, nBars);
  let sma                      = null;
  let rsiArr                      = null;
  let keyLevels           = [];
  let marks         = [];
  let vp     = { from: 0, to: 1 };
  let yManual                                      = null;
  let hover                                                                               = null;
  let plan                                                = null;
  let fitted = false;

  // ── DOM: two canvases (data + crosshair), HUD, axis tags, DS badge ──
  const main = new TC.RenderSurface(body, { onResize: () => schedule() });
  const over = new TC.RenderSurface(body, { className: 'tc-crosshair' });
  const hud = document.createElement('tc-hud')                                                                                                                     ;
  const lastTag = document.createElement('tc-axis-tag')                                                                        ;
  lastTag.setAttribute('variant', 'last');
  const badge = document.createElement('tc-ds-badge')                                   ;
  body.append(hud, lastTag, badge);
  const keyTags                        = [];
  const markTip = el('div', 'sp-mark-tip');
  markTip.hidden = true;
  body.append(markTip);
  body.classList.add('sp-chart');

  let geom = { W: 0, H: 0, plotW: 1, axisW: 64, stackH: 1, rects: [{ y: 0, h: 1 }], top: 0, bottom: 1, volTop: 0, volH: 0, marksTop: 0, yr: { min: 0, max: 1 } };

  const fmt = (v                           ) => TC.fmtNum(v, { dp: ins.dp });
  const yOf = (p        ) => geom.top + ((geom.yr.max - p) / (geom.yr.max - geom.yr.min)) * (geom.bottom - geom.top);
  const priceAt = (y        ) => geom.yr.max - ((y - geom.top) / (geom.bottom - geom.top)) * (geom.yr.max - geom.yr.min);
  const intervalMs = () => intervalMin * MINUTE;
  const crisp = (v        ) => main.crisp(v);

  function autoLevels()       {
    const n = s.c.length;
    let hi = -Infinity;
    for (let i = Math.max(0, n - 260); i < n - 40; i++) hi = Math.max(hi, s.h[i] );
    keyLevels = o.keyLevel === null ? [] : typeof o.keyLevel === 'number' ? [o.keyLevel] : [Number(hi.toFixed(ins.dp))];
    const at = (k        ) => s.t[Math.max(0, Math.min(n - 1, n - k))] ;
    marks = o.marks === 'auto' ? [
      { t: at(620), kind: 'E', label: 'Earnings · NVDA (after close)' },
      { t: at(410), kind: 'M', label: 'CPI 08:30 ET · 2.7% y/y' },
      { t: at(230), kind: 'D', label: 'Index rebalance' },
      { t: at(70), kind: 'J', label: 'Journal · ORB long 2 · +9.75 pts' },
    ] : Array.isArray(o.marks) ? o.marks : [];
  }

  async function recompute()                {
    const forS = s;
    const closes = s.c;
    const run = (kind                                   , period        )                        =>
      o.compute ? o.compute(kind, closes.slice(), period) : Promise.resolve(kind === 'indicator.sma' ? TC.sma({ values: closes, period }) : TC.rsi({ values: closes, period }));
    try {
      const [a, b] = await Promise.all([run('indicator.sma', smaPeriod), o.rsi ? run('indicator.rsi', 14) : Promise.resolve(null)]);
      if (forS !== s) return;
      sma = a;
      rsiArr = b;
      schedule();
    } catch {
      // Cancelled or failed: the progress pill reports it; the chart keeps drawing without overlays.
    }
  }

  // ── Geometry ──
  function layout()       {
    const W = main.width;
    const H = main.height;
    const axisW = Math.max(64, tokPx('--price-axis-min-w') || 64);
    const plotW = Math.max(1, W - axisW);
    const stackH = Math.max(1, H - TIME_AXIS_H);
    let rects = [{ y: 0, h: stackH }];
    if (o.rsi) {
      try {
        rects = computeStackRects(stackH, [0.74, 0.26], { gapPx: 1 });
      } catch {
        rects = [{ y: 0, h: stackH }]; // too short for a sub-pane: price only
      }
    }
    const pr = rects[0] ;
    const volH = Math.round(pr.h * VOL_FRAC);
    const marksTop = pr.y + pr.h - MARKS_H;
    const top = pr.y + 34; // clear of the two-line HUD
    const bottom = pr.y + pr.h - volH * 0.75;
    if (!fitted && plotW > 1) {
      vp = clampViewport(fitViewport(s.c.length, plotW, { barPx: o.barPx ?? 6, rightPadBars: 4 }), { bars: s.c.length });
      fitted = true;
    }
    vp = clampViewport(vp, { bars: s.c.length });
    let yr = yManual ?? yRange(s.h, s.l, vp.from, vp.to, 0.06);
    if (!yManual) {
      const reach = (yr.max - yr.min) * 0.5;
      for (const k of keyLevels) if (k > yr.min - reach && k < yr.max + reach) yr = { min: Math.min(yr.min, k - (yr.max - yr.min) * 0.04), max: Math.max(yr.max, k + (yr.max - yr.min) * 0.04) };
    }
    geom = { W, H, plotW, axisW, stackH, rects, top, bottom, volTop: pr.y + pr.h - volH, volH, marksTop, yr };
  }

  // ── Drawing ──
  let pending = false;
  function schedule()       {
    if (pending) return;
    pending = true;
    requestAnimationFrame(() => {
      pending = false;
      draw();
    });
  }

  function candle(ctx                          , x0        , w        , op        , hi        , lo        , cl        , up        , down        )       {
    const bodyW = Math.max(1, Math.round(w * 0.7) | 1);
    const cx = crisp(x0 + w / 2);
    const yt = yOf(Math.max(op, cl));
    const yb = yOf(Math.min(op, cl));
    const isUp = cl >= op;
    ctx.strokeStyle = ctx.fillStyle = isUp ? up : down;
    const left = Math.round(cx - bodyW / 2);
    const bh = Math.max(1, Math.round(yb - yt));
    ctx.beginPath();
    if (isUp && bodyW >= 3) {
      // Hollow up candle: 1px outline, wick stops at the body.
      ctx.moveTo(cx, yOf(hi));
      ctx.lineTo(cx, Math.round(yt) + 0.5);
      ctx.moveTo(cx, Math.round(yt) + bh - 0.5);
      ctx.lineTo(cx, yOf(lo));
      ctx.stroke();
      ctx.strokeRect(left + 0.5, Math.round(yt) + 0.5, bodyW - 1, Math.max(1, bh - 1));
    } else {
      ctx.moveTo(cx, yOf(hi));
      ctx.lineTo(cx, yOf(lo));
      ctx.stroke();
      ctx.fillRect(left, Math.round(yt), bodyW, bh);
    }
  }

  function draw()       {
    if (main.width === 0 || main.height === 0) return;
    layout();
    const { ctx } = main;
    const { plotW, stackH, rects, W, H } = geom;
    const n = s.c.length;
    const ppb = pxPerBar(vp, plotW);
    const a = Math.max(0, Math.floor(vp.from));
    const b = Math.min(n, Math.ceil(vp.to));
    const up = tok('--dir-up');
    const down = tok('--dir-down');
    const mono = tok('--font-mono');
    const axisPx = tokPx('--text-axis') || 11;

    main.clear();
    ctx.fillStyle = tok('--surface-0');
    ctx.fillRect(0, 0, W, H);

    // Grid: faint --chart-grid at nice price ticks and at the time ticks.
    const priceTicks           = TC.niceTicks(priceAt(geom.bottom), priceAt(geom.top), Math.max(2, Math.floor((geom.bottom - geom.top) / 48)));
    const t0 = s.t[0] ;
    const xOfT = (t        ) => pxAtBar(vp, (t - t0) / intervalMs() + 0.5, plotW);
    const tA = s.t[a] ?? t0;
    const tB = (s.t[Math.max(a, b - 1)] ?? t0) + intervalMs();
    const timeTicks           = TC.timeTicks(tA, tB, Math.max(2, Math.floor(plotW / 120)));
    ctx.strokeStyle = tok('--chart-grid');
    ctx.lineWidth = 1;
    ctx.beginPath();
    for (const v of priceTicks) {
      const y = crisp(yOf(v));
      ctx.moveTo(0, y);
      ctx.lineTo(plotW, y);
    }
    for (const t of timeTicks) {
      const x = crisp(xOfT(t));
      ctx.moveTo(x, 0);
      ctx.lineTo(x, stackH);
    }
    ctx.stroke();

    // Price pane content, clipped to the plot.
    const pr = rects[0] ;
    ctx.save();
    ctx.beginPath();
    ctx.rect(0, pr.y, plotW, pr.h);
    ctx.clip();

    // Volume tints in the bottom 18%.
    let vmax = 0;
    for (let i = a; i < b; i++) vmax = Math.max(vmax, s.v [i] );
    const vH = geom.volH - MARKS_H;
    const upTint = tok('--dir-up-tint');
    const downTint = tok('--dir-down-tint');
    const vbar = (x0        , w        , v        , isUp         ) => {
      const h = vmax > 0 ? (v / vmax) * vH : 0;
      ctx.fillStyle = isUp ? upTint : downTint;
      ctx.fillRect(Math.round(x0 + w * 0.15), Math.round(geom.marksTop - h), Math.max(1, Math.round(w * 0.7)), Math.round(h));
    };

    // Candles: raw when bars are wide enough, else the min/max aggregation plan (never LTTB).
    plan = null;
    if (ppb >= minBarPx) {
      for (let i = a; i < b; i++) vbar(pxAtBar(vp, i, plotW), ppb, s.v [i] , s.c[i]  >= s.o[i] );
      for (let i = a; i < b; i++) candle(ctx, pxAtBar(vp, i, plotW), ppb, s.o[i] , s.h[i] , s.l[i] , s.c[i] , up, down);
    } else {
      const slice = TC.ohlcSeries({ t: s.t.subarray(a, b), o: s.o.subarray(a, b), h: s.h.subarray(a, b), l: s.l.subarray(a, b), c: s.c.subarray(a, b), v: s.v .subarray(a, b) });
      const p = TC.planRender(slice, Math.max(1, (b - a) * ppb), { minBarPx });
      plan = p;
      const ps = p.series              ;
      vmax = 0;
      for (let k = 0; k < ps.c.length; k++) vmax = Math.max(vmax, ps.v [k] );
      const w = (p.spanMs / intervalMs()) * ppb;
      for (let k = 0; k < ps.c.length; k++) {
        const x0 = pxAtBar(vp, (ps.t[k]  - t0) / intervalMs(), plotW);
        vbar(x0, w, ps.v [k] , ps.c[k]  >= ps.o[k] );
        candle(ctx, x0, w, ps.o[k] , ps.h[k] , ps.l[k] , ps.c[k] , up, down);
      }
    }

    // SMA overlay (series-2 encoding from SERIES_STYLES).
    if (sma) {
      const st = TC.SERIES_STYLES[2];
      ctx.strokeStyle = tok('--series-2');
      ctx.lineWidth = st.width;
      ctx.setLineDash([...st.dash]);
      ctx.beginPath();
      let on = false;
      for (let i = Math.max(0, a - 1); i < Math.min(n, b + 1); i++) {
        const v = sma[i] ;
        if (Number.isNaN(v)) continue;
        const x = pxAtBar(vp, i + 0.5, plotW);
        if (on) ctx.lineTo(x, yOf(v));
        else {
          ctx.moveTo(x, yOf(v));
          on = true;
        }
      }
      ctx.stroke();
      ctx.setLineDash([]);
    }

    // Key level: 1px --accent-yellow line with a yellow axis tag.
    ctx.strokeStyle = tok('--accent-yellow');
    ctx.lineWidth = 1;
    keyLevels.forEach((k, i) => {
      const y = crisp(yOf(k));
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.lineTo(plotW, y);
      ctx.stroke();
      let tag = keyTags[i];
      if (!tag) {
        tag = document.createElement('tc-axis-tag')                  ;
        tag.setAttribute('variant', 'key');
        body.append(tag);
        keyTags.push(tag);
      }
      tag.set(fmt(k));
      tag.y = yOf(k);
      tag.hidden = yOf(k) < pr.y || yOf(k) > pr.y + pr.h;
    });

    // Event marks E/M/D/J in the volume margin, never over candles.
    ctx.font = `600 ${axisPx - 1}px ${mono}`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    for (const m of marks) {
      const x = Math.round(xOfT(m.t));
      if (x < 6 || x > plotW - 6) continue;
      ctx.fillStyle = tok('--surface-3');
      ctx.fillRect(x - 6, geom.marksTop + 1, 12, MARKS_H - 2);
      ctx.fillStyle = m.kind === 'J' ? tok('--accent-cyan') : tok('--text-secondary');
      ctx.fillText(m.kind, x, geom.marksTop + MARKS_H / 2);
    }
    ctx.restore();

    // RSI sub-pane: shares the time axis; 1px hairline gap, no header (HUD line 2 is the legend).
    const rr = rects[1];
    if (rr) {
      ctx.fillStyle = tok('--border-hairline');
      ctx.fillRect(0, rr.y - 1, W, 1);
      const ry = (v        ) => rr.y + 6 + ((100 - v) / 100) * (rr.h - 12);
      ctx.strokeStyle = tok('--chart-grid');
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(0, crisp(ry(50)));
      ctx.lineTo(plotW, crisp(ry(50)));
      ctx.stroke();
      ctx.strokeStyle = tok('--border-strong');
      ctx.setLineDash([2, 3]);
      ctx.beginPath();
      for (const lv of [30, 70]) {
        ctx.moveTo(0, crisp(ry(lv)));
        ctx.lineTo(plotW, crisp(ry(lv)));
      }
      ctx.stroke();
      ctx.setLineDash([]);
      if (rsiArr) {
        const st = TC.SERIES_STYLES[1];
        ctx.save();
        ctx.beginPath();
        ctx.rect(0, rr.y, plotW, rr.h);
        ctx.clip();
        ctx.strokeStyle = tok('--series-1');
        ctx.lineWidth = st.width;
        ctx.beginPath();
        let on = false;
        for (let i = Math.max(0, a - 1); i < Math.min(n, b + 1); i++) {
          const v = rsiArr[i] ;
          if (Number.isNaN(v)) continue;
          const x = pxAtBar(vp, i + 0.5, plotW);
          if (on) ctx.lineTo(x, ry(v));
          else {
            ctx.moveTo(x, ry(v));
            on = true;
          }
        }
        ctx.stroke();
        ctx.restore();
      }
      ctx.fillStyle = tok('--text-axis-color');
      ctx.font = `${axisPx}px ${mono}`;
      ctx.textAlign = 'right';
      for (const lv of [70, 30]) ctx.fillText(String(lv), W - 6, ry(lv));
    }

    // Axes: hairline separators, then labels in --text-axis-color (never directional).
    ctx.fillStyle = tok('--border-hairline');
    ctx.fillRect(Math.round(plotW), 0, 1, stackH);
    ctx.fillRect(0, Math.round(stackH), W, 1);
    ctx.fillStyle = tok('--text-axis-color');
    ctx.font = `${axisPx}px ${mono}`;
    ctx.textAlign = 'right';
    ctx.textBaseline = 'middle';
    for (const v of priceTicks) {
      const y = yOf(v);
      if (y > pr.y + 8 && y < pr.y + pr.h - 6) ctx.fillText(fmt(v), W - 6, y);
    }
    ctx.textAlign = 'center';
    const spanDays = (tB - tA) / 86_400_000;
    for (const t of timeTicks) {
      const d = new Date(t);
      const label = spanDays >= 3 ? `${two(d.getUTCMonth() + 1)}-${two(d.getUTCDate())}` : d.getUTCHours() === 0 && d.getUTCMinutes() === 0 ? `${two(d.getUTCMonth() + 1)}-${two(d.getUTCDate())}` : `${two(d.getUTCHours())}:${two(d.getUTCMinutes())}`;
      const x = xOfT(t);
      if (x > 16 && x < plotW - 16) ctx.fillText(label, x, stackH + TIME_AXIS_H / 2 + 1);
    }

    // Last price tag (--surface-4/5, never green or red) with the live countdown beneath.
    const last = s.c[n - 1] ;
    lastTag.y = Math.max(pr.y + 8, Math.min(pr.y + pr.h - 8, yOf(last)));
    tickCountdown(true);

    // DS badge: hidden at 1:1, "AGG <span>" under min/max aggregation.
    const visible = { from: tA, to: tB };
    badge.badge = plan ? TC.dsBadge(plan, { mode: live ? 'live' : 'hybrid', live, keyLevels, visible }) : { text: null, escalate: false, tooltip: null };

    drawOverlay();
  }

  // ── Crosshair overlay: 1px dashed --accent-cyan-line [4,4], snapped to the bar centre ──
  function drawOverlay()       {
    if (over.width === 0) return;
    const { ctx } = over;
    over.clear();
    const i = hover?.i ?? s.c.length - 1;
    showBar(i);
    if (!hover) return;
    const { plotW, stackH, W } = geom;
    const axisPx = tokPx('--text-axis') || 11;
    const mono = tok('--font-mono');
    const x = over.crisp(pxAtBar(vp, hover.i + 0.5, plotW));
    ctx.strokeStyle = tok('--accent-cyan-line');
    ctx.lineWidth = 1;
    ctx.setLineDash([4, 4]);
    ctx.beginPath();
    ctx.moveTo(x, 0);
    ctx.lineTo(x, stackH);
    if (hover.local && hover.y !== null) {
      const y = over.crisp(hover.y);
      ctx.moveTo(0, y);
      ctx.lineTo(plotW, y);
    }
    ctx.stroke();
    ctx.setLineDash([]);
    ctx.font = `${axisPx}px ${mono}`;
    ctx.textBaseline = 'middle';
    const pill = (text        , cx        , cy        , align                    ) => {
      const w = ctx.measureText(text).width + 10;
      const left = align === 'center' ? cx - w / 2 : cx - w;
      ctx.fillStyle = tok('--surface-4');
      ctx.fillRect(Math.round(left), Math.round(cy - 8), Math.round(w), 16);
      ctx.fillStyle = tok('--text-primary');
      ctx.textAlign = 'center';
      ctx.fillText(text, left + w / 2, cy);
    };
    const d = new Date(s.t[hover.i] );
    pill(`${two(d.getUTCMonth() + 1)}-${two(d.getUTCDate())} ${two(d.getUTCHours())}:${two(d.getUTCMinutes())}`, x, stackH + TIME_AXIS_H / 2, 'center');
    if (hover.local && hover.y !== null && hover.price !== null) pill(fmt(hover.price), W - 1, hover.y, 'right');
  }

  function showBar(i        )       {
    const n = s.c.length;
    const k = Math.max(0, Math.min(n - 1, i));
    hud.setMeta({ symbol, tf: tfLabel(intervalMin), venue: ins.venue });
    hud.setBar({ o: s.o[k], h: s.h[k], l: s.l[k], c: s.c[k], ref: k > 0 ? s.c[k - 1] : s.o[k] }, ins.dp);
    const ind           = [{ label: `SMA ${smaPeriod}`, value: sma && !Number.isNaN(sma[k] ) ? sma[k] : null, dp: ins.dp }];
    if (o.rsi) ind.push({ label: 'RSI 14', value: rsiArr && !Number.isNaN(rsiArr[k] ) ? rsiArr[k] : null, dp: 1 });
    ind.push({ label: 'Vol', value: s.v [k], compact: true });
    hud.setIndicators(ind);
  }

  // ── Live countdown under the last-price tag (data-live panes only) ──
  let lastSecond = -1;
  function tickCountdown(force = false)       {
    const now = Date.now();
    const sec = Math.floor(now / 1000);
    if (!force && sec === lastSecond) return;
    lastSecond = sec;
    const c = s.c[s.c.length - 1];
    lastTag.set(fmt(c), live ? TC.fmtCountdown(TC.barCloseIn(now, intervalMs())) : null);
  }
  const offFrame             = live ? TC.frames.add(() => tickCountdown()) : () => {};

  // ── Pointer → crosshair (local overlay + link bus, coalesced per frame) ──
  const onMove = (e              ) => {
    const r = body.getBoundingClientRect();
    const x = e.clientX - r.left;
    const y = e.clientY - r.top;
    if (x < 0 || x > geom.plotW || y < 0 || y > geom.stackH) return onLeave();
    const snap = snapToBar(vp, x, geom.plotW);
    const i = Math.max(0, Math.min(s.c.length - 1, snap.index));
    const pr = geom.rects[0] ;
    const inPrice = y >= pr.y && y <= pr.y + pr.h;
    hover = { i, price: inPrice ? priceAt(y) : null, y, local: true };
    bus.publish('crosshair', { t: s.t[i] , price: hover.price }, id);
    drawOverlay();
    const m = marks.find((mk) => Math.abs(pxAtBar(vp, (mk.t - s.t[0] ) / intervalMs() + 0.5, geom.plotW) - x) < 7 && y > geom.marksTop && y < geom.marksTop + MARKS_H);
    markTip.hidden = !m;
    if (m) {
      markTip.textContent = `${m.kind} · ${m.label}`;
      markTip.style.transform = `translate(${Math.round(Math.min(x, geom.plotW - 220))}px, ${Math.round(geom.marksTop - 24)}px)`;
    }
  };
  const onLeave = () => {
    if (!hover) return;
    hover = null;
    markTip.hidden = true;
    bus.publish('crosshair', null, id);
    drawOverlay();
  };
  body.addEventListener('pointermove', onMove);
  body.addEventListener('pointerleave', onLeave);

  const indexAt = (t        ) => {
    let lo = 0;
    let hi = s.t.length - 1;
    while (lo < hi) {
      const m = (lo + hi + 1) >> 1;
      if (s.t[m]  <= t) lo = m;
      else hi = m - 1;
    }
    return lo;
  };

  const offs                    = [
    bus.subscribe(id, 'crosshair', ((p                                            ) => {
      hover = p ? { i: indexAt(p.t), price: p.price, y: null, local: false } : null;
      drawOverlay();
    })                            ),
    bus.subscribe(id, 'symbol', ((sym        ) => view.setSymbol(sym))                            ),
    bus.subscribe(id, 'interval', ((tf                             ) => {
      const mult                         = { m: 1, h: 60, D: 1440 };
      if (mult[tf.unit]) view.setInterval(tf.n * mult[tf.unit] );
    })                            ),
  ];

  const offControls = attachChartControls(body, {
    get: () => vp,
    set: (next    ) => {
      vp = clampViewport(next, { bars: s.c.length });
      schedule();
    },
    plotW: () => geom.plotW,
    bars: () => s.c.length,
    onYDrag: (dy        ) => {
      const yr = yManual ?? geom.yr;
      const f = Math.exp(dy * 0.006);
      const mid = (yr.max + yr.min) / 2;
      const half = ((yr.max - yr.min) / 2) * f;
      yManual = { min: mid - half, max: mid + half };
      schedule();
    },
    onYReset: () => {
      yManual = null;
      schedule();
    },
  });

  const view            = {
    get symbol() {
      return symbol;
    },
    get intervalMin() {
      return intervalMin;
    },
    get series() {
      return s;
    },
    get dp() {
      return ins.dp;
    },
    get keyLevels() {
      return keyLevels;
    },
    setSymbol(sym, hintStart) {
      if (sym === symbol) return;
      symbol = sym;
      ins = instrument(sym, hintStart);
      s = barsFor(sym, intervalMin, nBars, hintStart);
      reset();
    },
    setInterval(min) {
      if (min === intervalMin) return;
      intervalMin = min;
      s = barsFor(symbol, intervalMin, nBars, ins.start);
      reset();
    },
    focusPrice() {
      return hover?.price ?? s.c[s.c.length - 1] ;
    },
    addKeyLevel(p) {
      keyLevels.push(Number(p.toFixed(ins.dp)));
      schedule();
    },
    recompute,
    resetView() {
      fitted = false;
      yManual = null;
      schedule();
    },
    destroy() {
      offFrame();
      for (const f of offs) f();
      offControls();
      body.removeEventListener('pointermove', onMove);
      body.removeEventListener('pointerleave', onLeave);
      main.destroy();
      over.destroy();
      for (const e of [hud, lastTag, badge, markTip, ...keyTags]) e.remove();
    },
  };

  function reset()       {
    sma = null;
    rsiArr = null;
    hover = null;
    yManual = null;
    fitted = false;
    for (const t of keyTags) t.remove();
    keyTags.length = 0;
    autoLevels();
    pane.setAttribute('label', `${symbol} · ${tfLabel(intervalMin)}`);
    o.onChange?.(view);
    void recompute();
    schedule();
  }

  autoLevels();
  pane.setAttribute('label', `${symbol} · ${tfLabel(intervalMin)}`);
  void recompute();
  schedule();
  return view;
}
