/**
 * screener.html: createLayout('screener-chart'), screener s1 (60%) and chart c1 (40%), both group A.
 *
 * Proves: a Bloomberg-dense screener (3-tier header, 2,400 virtualised rows, sticky symbol
 * column with the matched count, cyan sort arrow, only delta columns coloured) beside a
 * TradingView-clean chart in one viewport; sort and filter run as `table.query` jobs in a worker
 * inside `ledger.withLocalZone` (zero network); a preset switch runs a 450ms `demo.sleep` so the
 * status-strip progress pill shows (hidden ≤ 150ms); the chart follows the selected row.
 */
import { bootPage } from './kit.js';
import { fw, isSamplePage } from './fw.js';
import { screenerUniverse } from './data.js';
import { mountChartPane, mountScreener,                     } from './views.js';

async function boot()                {
  const universe = screenerUniverse(2400);
  let scr                        = null;
  let filterOn = false;

  const page = await bootPage({
    name: 'screener',
    layout: fw('createLayout')('screener-chart'),
    drawer: 'collapsed',
    mounters: {
      screener: (ctx) => (scr = mountScreener(ctx, universe)),
      chart: (ctx) => mountChartPane(ctx, { barPx: 5, bars: 900 }),
    },
    scenarios: {
      sort: () => scr .sort('chgPct', 'desc'),
      filter: () => {
        filterOn = !filterOn;
        return scr .setFilter('tech', filterOn);
      },
      preset: () => scr .setPreset('Unusual volume'),
    },
    localScenarios: ['sort', 'filter'],
  });

  // The chart starts on the top Momentum row, so both panes agree from the first frame.
  const first = universe.rows
    .filter((r) => Number(r.chgPct) > 2 && Number(r.relVol) > 1.5 && Number(r.last) > 10)
    .reduce                                       ((best, r) => (!best || Number(r.chgPct) > Number(best.chgPct) ? r : best), null);
  if (first) {
    page.applySymbol('s1', String(first.sym));
    page.setTopSymbol(String(first.sym), `${first.sector} · ${first.venue}`);
  }
}

if (isSamplePage('screener')) void boot();
