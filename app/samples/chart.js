/**
 * chart.html: createLayout('chart-deep'), c1 is a data-live chart pane with an RSI 14 sub-pane;
 * the drawer is open with a metrics card that joins link group A as pane "d1".
 *
 * Proves: TradingView-clean tokens (hollow-up / filled-down candles, faint --chart-grid, 11px
 * mono axis in --text-axis-color, SMA 20 in series-2, one --accent-yellow key level with its axis
 * tag, last-price tag on --surface-4/5 with the bar-close countdown, HUD as the legend, DS badge
 * under min/max aggregation), viewport maths (drag pan, wheel zoom at the pointer, axis drag,
 * double-click reset via attachChartControls), stack geometry (computeStackRects), and the
 * crosshair shared with the metrics card once per frame. One armed control (yellow outline).
 */
import { bootPage,                 } from './kit.js';
import { fw, isSamplePage, TC } from './fw.js';
import { mountChartPane, mountMetrics } from './views.js';
                                                 

let chart                   = null;

function hero(c           )       {
  const s = c.series;
  const n = s.c.length;
  const sessionBars = Math.max(1, Math.round(390 / c.intervalMin));
  const last = s.c[n - 1] ;
  const ref = s.c[Math.max(0, n - 1 - sessionBars)] ;
  const d = TC.fmtDelta(last - ref, { dp: c.dp });
  document.getElementById('sp-hero') .textContent = TC.fmtNum(last, { dp: c.dp });
  const dEl = document.getElementById('sp-hero-delta') ;
  dEl.textContent = `${d.text} pts  ${TC.fmtPct(((last - ref) / ref) * 100, { signed: true })}`;
  dEl.setAttribute('data-dir', d.dir);
  document.getElementById('sp-symbol') .textContent = c.symbol;
  const alert = document.getElementById('sp-alert-text');
  if (alert) alert.textContent = c.keyLevels.length ? `Alert at key level ${TC.fmtNum(c.keyLevels[0], { dp: c.dp })}` : 'No key level';
}

async function boot()                {
  const page = await bootPage({
    name: 'chart',
    layout: fw('createLayout')('chart-deep'),
    drawer: 'open',
    mounters: {
      chart: (ctx) => {
        ctx.pane.setAttribute('data-live', 'true');
        const h = mountChartPane(ctx, {
          intervalMin: 1,
          bars: 2400,
          barPx: 2.2,
          minBarPx: 5,
          live: true,
          onChange: (v) => {
            hero(v);
            ctx.pane.flashLink?.();
          },
        });
        chart = h.chart;
        hero(h.chart);
        return h;
      },
    },
    scenarios: {
      indicator: () => chart .recompute(),
    },
    localScenarios: ['indicator'],
    extraChecks: ()               => {
      const body = page.pane('c1')?.body;
      const tag = body?.querySelector('tc-axis-tag[variant="last"]');
      const key = body?.querySelector('tc-axis-tag[variant="key"]');
      const ds = body?.querySelector('tc-ds-badge');
      const h = body?.getBoundingClientRect().height ?? 0;
      let stack = 'n/a';
      try {
        stack = JSON.stringify(fw('computeStackRects')(Math.round(h - 20), [0.74, 0.26], { gapPx: 1 }).map((r                          ) => [Math.round(r.y), Math.round(r.h)]));
      } catch (err) {
        stack = (err         ).message;
      }
      return [
        { id: 'live-countdown', pass: !!tag?.hasAttribute('data-countdown'), detail: `last-price tag ${tag?.textContent?.trim() ?? 'missing'}` },
        { id: 'key-level-tag', pass: !!key, detail: `key level tag ${key?.textContent?.trim() ?? 'missing'}` },
        { id: 'ds-badge', pass: !!ds?.textContent?.trim(), detail: `DS badge "${ds?.textContent?.trim() ?? ''}" (zoom in past 5px/bar and it hides at 1:1)` },
        { id: 'stack-geometry', pass: null, detail: `computeStackRects(${Math.round(h - 20)}, [0.74, 0.26]) → [y, h] ${stack}` },
      ];
    },
  });

  mountMetrics(document.getElementById('sp-metrics-host') , page, () => chart);

  // The single armed control: claims 'armed' in the focus registry (data-armed is mirrored).
  const arm = document.getElementById('sp-arm') ;
  arm.addEventListener('click', () => {
    const f = TC.focus ?? null;
    if (!f) return;
    if (f.holders().armed === arm.id) f.release('armed', arm.id);
    else f.claim('armed', arm.id);
    const on = f.holders().armed === arm.id;
    arm.textContent = on ? 'Armed' : 'Arm';
    page.log(on ? 'alert armed (data-armed: 1 holder)' : 'alert disarmed');
  });
}

if (isSamplePage('chart')) void boot();
