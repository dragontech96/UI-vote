/**
 * palette.html: monitor-2x2 with the ⌘K palette opened on load, buffer "nq" (`?q=` overrides).
 *
 * Proves: ≥ 40 items across ticker/view/layout/command ranked by core/palette.ts rankCandidates,
 * matched ranges highlighted, hint column, no dimming behind the palette (anchored under the top
 * bar, never a full-screen layer), and that Enter publishes the top ticker into the active
 * pane's link group (w1, group A: c1 and m1 follow; w2 in group B does not).
 */
import { bootPage, nextFrame,                 } from './kit.js';
import { fw, isSamplePage } from './fw.js';
import { linkProof, monitorMounters } from './views.js';

async function boot()                {
  const q = new URLSearchParams(location.search).get('q') ?? 'nq';

  const page = await bootPage({
    name: 'palette',
    layout: fw('createLayout')('monitor-2x2'),
    drawer: 'collapsed',
    mounters: monitorMounters(),
    extraChecks: async ()                        => {
      const items = page.palette.items;
      const kinds = new Set(items.map((i) => i.kind));
      const rank = fw('rankCandidates');
      const top = rank('nq', items)[0];
      const cmds = rank('>link', items);
      const iv = rank(':15', items);
      const checks               = [
        { id: 'palette-items', pass: items.length >= 40 && kinds.size === 4, detail: `${items.length} items, kinds: ${[...kinds].join(', ')}` },
        { id: 'palette-rank-nq', pass: top?.item.id === 'NQ1!', detail: `top hit for "nq": ${top?.item.label} (score ${top?.score.toFixed(1)}, ranges ${JSON.stringify(top?.ranges)})` },
        { id: 'palette-scope-command', pass: cmds.length > 0 && cmds.every((h                            ) => h.item.kind === 'command'), detail: `">link" → ${cmds.length} commands only` },
        { id: 'palette-scope-interval', pass: iv.length === 1 && iv[0].item.id === 'interval:15m', detail: `":15" → ${iv.map((h                          ) => h.item.id).join(', ')}` },
      ];
      await nextFrame();
      return [...checks, ...(await linkProof(page))];
    },
  });

  page.handles.get('w1')?.onSymbol?.('ES1!');
  page.handles.get('m1')?.onSymbol?.('ES1!');
  page.palette.open('all', q);
}

if (isSamplePage('palette')) void boot();
