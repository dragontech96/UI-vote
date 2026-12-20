/**
 * monitor.html: createLayout('monitor-2x2'), drawer collapsed (the owner's monitor-first default).
 *
 *   w1 watchlist (futures, group A)   │ w2 watchlist (macro, group B)
 *   ──────────────────────────────────┼──────────────────────────────────
 *   m1 8×8 correlation (group A)      │ c1 chart (group A, chart density)
 *
 * Proves: density per pane (dense tables at 26px rows beside a chart-density pane in a dense
 * shell), 1px pane gaps, neutral chrome, link groups (a w1 row moves c1 and highlights m1; w2 is
 * group B and moves nobody), zero document scroll.
 */
import { bootPage } from './kit.js';
import { fw, isSamplePage } from './fw.js';
import { linkProof, monitorMounters } from './views.js';

async function boot()                {
  const page = await bootPage({
    name: 'monitor',
    layout: fw('createLayout')('monitor-2x2'),
    drawer: 'collapsed',
    mounters: monitorMounters(),
    extraChecks: () => linkProof(page),
  });

  // Start with ES1! selected in group A (the chart already shows it).
  page.handles.get('w1')?.onSymbol?.('ES1!');
  page.handles.get('m1')?.onSymbol?.('ES1!');
}

if (isSamplePage('monitor')) void boot();
