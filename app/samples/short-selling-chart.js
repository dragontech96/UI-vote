/**
 * c1 of short-selling.html: the Style A 大市沽空 chart (plan ui-switch-r2-FINAL §3.3). One DPR-scaled canvas,
 * three stacked panes from computeStackRects (0.5 / 0.3 / 0.2, 1px gaps):
 *
 *   1  60 HSI daily candles, hollow up / filled down (the only directional colour), last-close axis tag
 *   2  market short-sell ratio bars (series-2 on a rise, series-1 otherwise) + 5MA line (text-primary)
 *   3  short turnover bars (series-3)
 *
 * Under them: faint grid, mono axis text, x labels every 10th day, the hkstockradar fallback span (surface-3) and
 * the band-crossing marks (S+ series-1, S- text-tertiary, dashed). Hover publishes crosshair { t, i } on link
 * group A and tints the column; a crosshair from the table (t1) tints the same column. Static data: no pan/zoom.
 */
import { SS_DAYS, SS_META } from './short-selling-data.js';
import { fw, TC, tok, tokPx } from './fw.js';
                                                     

                        
               
                   
                   
                   
                   
                        
                       
                            
                     
                   
                           
                              
                
                    
 

export const DAYS = SS_DAYS                    ;
export const CHART_LABEL = `恒指 HSI · 大市沽空 · ${DAYS.length} trade days`;
const X_AXIS_H = 20;
const RATIOS = [0.5, 0.3, 0.2]         ;

const isNum = (v         )              => typeof v === 'number' && Number.isFinite(v);
/** Epoch ms of a trade date at 00:00 UTC (the crosshair channel carries time, like the other charts). */
export const dayMs = (date        )         => Date.parse(`${date}T00:00:00Z`);

/** Index of the column under x (plot coordinates), clamped to the data. */
export function columnAt(x        , plotW        , n        )         {
  if (n <= 0 || plotW <= 0) return -1;
  return Math.max(0, Math.min(n - 1, Math.floor((x / plotW) * n)));
}

/** min / max of the finite values with a fractional pad (a flat series gets ±1). */
function domain(values                            , pad        , floor0 = false)                               {
  const f = values.filter(isNum);
  if (!f.length) return { min: 0, max: 1 };
  let min = Math.min(...f);
  let max = Math.max(...f);
  if (min === max) {
    min -= 1;
    max += 1;
  }
  const span = max - min;
  min = floor0 ? 0 : min - span * pad;
  max += span * pad;
  return { min, max };
}

export function mountSsChart({ id, pane, page }          )             {
  const computeStackRects = fw                                                                                                                 ('computeStackRects');
  pane.setAttribute('label', CHART_LABEL);
  pane.body.classList.add('sp-chart');
  const surface = new TC.RenderSurface(pane.body, { onResize: () => draw() });
  const lastTag = document.createElement('tc-axis-tag')                                                                        ;
  lastTag.setAttribute('variant', 'last');
  pane.body.append(lastTag);

  const n = DAYS.length;
  let hover = -1;
  let geom = { plotW: 1, rects: []                               };
  const lastFallback = [...DAYS].reverse().find((d) => d.fallback)?.date ?? null;

  function stack(h        )                             {
    try {
      return computeStackRects(h, RATIOS, { gapPx: 1 });
    } catch {
      return computeStackRects(h, RATIOS, { gapPx: 1, subMinPx: 16 });
    }
  }

  function draw()       {
    const W = surface.width;
    const H = surface.height;
    if (W <= 0 || H <= 0) return;
    const ctx = surface.ctx;
    const axisW = Math.max(64, tokPx('--price-axis-min-w') || 64);
    const plotW = Math.max(1, W - axisW);
    const rects = stack(Math.max(60, H - X_AXIS_H));
    geom = { plotW, rects };
    const slot = plotW / n;
    const xc = (i        )         => (i + 0.5) * slot;
    const mono = tok('--font-mono');
    const axisPx = tokPx('--text-axis') || 11;
    const grid = tok('--chart-grid');
    const axisColor = tok('--text-axis-color');

    surface.clear();
    ctx.fillStyle = tok('--surface-0');
    ctx.fillRect(0, 0, W, H);
    const bottom = rects[rects.length - 1] .y + rects[rects.length - 1] .h;

    // Fallback span (hkstockradar rows): one band behind all three panes.
    const fb = DAYS.map((d, i) => (d.fallback ? i : -1)).filter((i) => i >= 0);
    if (fb.length) {
      ctx.fillStyle = tok('--surface-3');
      ctx.fillRect(fb[0]  * slot, 0, (fb[fb.length - 1]  - fb[0]  + 1) * slot, bottom);
    }
    // Hover column.
    if (hover >= 0) {
      ctx.fillStyle = tok('--accent-cyan-tint');
      ctx.fillRect(hover * slot, 0, slot, bottom);
    }

    ctx.font = `${axisPx}px ${mono}`;
    ctx.textBaseline = 'middle';
    const yAxis = (r                          , d                              , fmt                       )                          => {
      const yOf = (v        )         => r.y + 4 + ((d.max - v) / (d.max - d.min)) * (r.h - 8);
      const ticks           = TC.niceTicks(d.min, d.max, Math.max(2, Math.floor(r.h / 40)));
      ctx.lineWidth = surface.hairline;
      for (const t of ticks) {
        const y = surface.crisp(yOf(t));
        if (y < r.y + 2 || y > r.y + r.h - 2) continue;
        ctx.strokeStyle = grid;
        ctx.beginPath();
        ctx.moveTo(0, y);
        ctx.lineTo(plotW, y);
        ctx.stroke();
        ctx.fillStyle = axisColor;
        ctx.textAlign = 'left';
        ctx.fillText(fmt(t), plotW + 6, y);
      }
      return yOf;
    };
    // Pane separators (the 1px gaps) and vertical grid every 10th day.
    ctx.strokeStyle = grid;
    ctx.lineWidth = surface.hairline;
    for (let i = 0; i < n; i += 10) {
      const x = surface.crisp(xc(i));
      ctx.beginPath();
      ctx.moveTo(x, 0);
      ctx.lineTo(x, bottom);
      ctx.stroke();
    }
    for (const r of rects.slice(1)) {
      const y = surface.crisp(r.y - 0.5);
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.lineTo(W, y);
      ctx.stroke();
    }

    // Pane 1: HSI candles.
    const r1 = rects[0] ;
    const d1 = domain([...DAYS.map((d) => d.h), ...DAYS.map((d) => d.l)], 0.06);
    const y1 = yAxis(r1, d1, (v) => TC.fmtNum(v, { dp: 0 }));
    const up = tok('--dir-up');
    const down = tok('--dir-down');
    const bodyW = Math.max(1, Math.round(slot * 0.62) | 1);
    for (let i = 0; i < n; i++) {
      const d = DAYS[i] ;
      if (!isNum(d.c) || !isNum(d.h) || !isNum(d.l)) continue;
      const op = isNum(d.o) ? d.o : d.c;
      const isUp = d.c >= op;
      const cx = surface.crisp(xc(i));
      const yt = Math.round(y1(Math.max(op, d.c)));
      const bh = Math.max(1, Math.round(y1(Math.min(op, d.c))) - yt);
      const left = Math.round(cx - bodyW / 2);
      ctx.strokeStyle = ctx.fillStyle = isUp ? up : down;
      ctx.beginPath();
      if (isUp && bodyW >= 3) {
        ctx.moveTo(cx, y1(d.h));
        ctx.lineTo(cx, yt + 0.5);
        ctx.moveTo(cx, yt + bh - 0.5);
        ctx.lineTo(cx, y1(d.l));
        ctx.stroke();
        ctx.strokeRect(left + 0.5, yt + 0.5, bodyW - 1, Math.max(1, bh - 1));
      } else {
        ctx.moveTo(cx, y1(d.h));
        ctx.lineTo(cx, y1(d.l));
        ctx.stroke();
        ctx.fillRect(left, yt, bodyW, bh);
      }
    }
    const lastC = [...DAYS].reverse().find((d) => isNum(d.c))?.c;
    if (isNum(lastC)) {
      lastTag.set(TC.fmtNum(lastC, { dp: 2 }));
      lastTag.y = y1(lastC);
    }

    // Pane 2: ratio bars + 5MA.
    const r2 = rects[1] ;
    const d2 = domain([...DAYS.map((d) => d.ratio), ...DAYS.map((d) => d.ma5)], 0.08);
    const y2 = yAxis(r2, d2, (v) => `${TC.fmtNum(v, { dp: 0 })}%`);
    const base2 = r2.y + r2.h - 4;
    for (let i = 0; i < n; i++) {
      const d = DAYS[i] ;
      if (!isNum(d.ratio)) continue;
      ctx.fillStyle = isNum(d.ratioChgPp) && d.ratioChgPp > 0 ? tok('--series-2') : tok('--series-1');
      const y = y2(d.ratio);
      ctx.fillRect(Math.round(xc(i) - bodyW / 2), Math.round(y), bodyW, Math.max(1, Math.round(base2 - y)));
    }
    ctx.strokeStyle = tok('--text-primary');
    ctx.lineWidth = 1.25;
    ctx.beginPath();
    let pen = false;
    for (let i = 0; i < n; i++) {
      const v = DAYS[i] .ma5;
      if (!isNum(v)) {
        pen = false;
        continue;
      }
      if (pen) ctx.lineTo(xc(i), y2(v));
      else ctx.moveTo(xc(i), y2(v));
      pen = true;
    }
    ctx.stroke();

    // Pane 3: short turnover bars (HKD bn).
    const r3 = rects[2] ;
    const d3 = domain(DAYS.map((d) => d.turnoverB), 0.08, true);
    const y3 = yAxis(r3, d3, (v) => `${TC.fmtNum(v, { dp: 0 })}B`);
    ctx.fillStyle = tok('--series-3');
    const base3 = r3.y + r3.h - 4;
    for (let i = 0; i < n; i++) {
      const v = DAYS[i] .turnoverB;
      if (!isNum(v)) continue;
      const y = y3(v);
      ctx.fillRect(Math.round(xc(i) - bodyW / 2), Math.round(y), bodyW, Math.max(1, Math.round(base3 - y)));
    }

    // Band-crossing marks: dashed verticals over all panes, labelled at the top.
    ctx.setLineDash([3, 3]);
    ctx.lineWidth = 1;
    ctx.textAlign = 'center';
    for (let i = 0; i < n; i++) {
      const e = DAYS[i] .event;
      if (!e) continue;
      const color = e === 'S+' ? tok('--series-1') : tok('--text-tertiary');
      const x = surface.crisp(xc(i));
      ctx.strokeStyle = color;
      ctx.beginPath();
      ctx.moveTo(x, r1.y + 14);
      ctx.lineTo(x, bottom);
      ctx.stroke();
      ctx.fillStyle = color;
      ctx.fillText(e, x, r1.y + 7);
    }
    ctx.setLineDash([]);

    // Pane captions and the fallback label (axis text colour, top-left of each pane).
    ctx.textAlign = 'left';
    ctx.fillStyle = axisColor;
    ctx.fillText('恒指 HSI', 6, r1.y + 22);
    ctx.fillText('大市沽空 ratio % · 5MA', 6, r2.y + 10);
    ctx.fillText('Short turnover HKD', 6, r3.y + 10);
    if (fb.length && lastFallback) ctx.fillText(`hkstockradar fallback → ${lastFallback}`, fb[0]  * slot + 6, r1.y + r1.h - 10);

    // X labels every 10th day (MM-DD), and the last day.
    ctx.textBaseline = 'middle';
    ctx.textAlign = 'center';
    for (let i = 0; i < n; i += 10) ctx.fillText(DAYS[i] .date.slice(5), xc(i), bottom + X_AXIS_H / 2);
  }

  function setHover(i        )       {
    if (i === hover) return;
    hover = i;
    draw();
  }

  const onMove = (e              )       => {
    const r = pane.body.getBoundingClientRect();
    const x = e.clientX - r.left;
    if (x > geom.plotW) return;
    const i = columnAt(x, geom.plotW, n);
    if (i < 0 || i === hover) return;
    setHover(i);
    page.bus.publish('crosshair', { t: dayMs(DAYS[i] .date), i }, id);
  };
  const onLeave = ()       => {
    setHover(-1);
    page.bus.publish('crosshair', null, id);
  };
  pane.body.addEventListener('pointermove', onMove);
  pane.body.addEventListener('pointerleave', onLeave);
  const off = page.bus.subscribe(id, 'crosshair', ((p                                  ) => {
    if (!p) return setHover(-1);
    const i = isNum(p.i) ? p.i : DAYS.findIndex((d) => dayMs(d.date) === p.t);
    setHover(i);
  })         );
  page.setTopSymbol('HSI', `恒指 · 大市沽空 Market short selling · sample data as of ${SS_META.asOf} (SGT)`);

  return {
    symbol: () => 'HSI',
    resetView: () => setHover(-1),
    destroy: () => {
      off();
      pane.body.removeEventListener('pointermove', onMove);
      pane.body.removeEventListener('pointerleave', onLeave);
      surface.destroy();
      lastTag.remove();
    },
  };
}
