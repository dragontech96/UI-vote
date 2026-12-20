/**
 * layouts.html: the layout model end to end. The five presets as 24px glyphs drawn from their
 * split trees; the selected one renders live in tc-workspace with every pane kind mounted; a
 * MemoryVault save/load round trip through serializeLayout/parseLayout (keys layout:<id> and
 * layout:last); the JSON follows splitter drags (tc-layout-change).
 */
import { bootPage,                                                          } from './kit.js';
import { el, fw, isSamplePage } from './fw.js';
import { screenerUniverse } from './data.js';
import { mountChartPane, mountJournal, mountMatrix, mountScreener, mountWatchlist, mountWire, mountYield } from './views.js';

const PRESETS                          = [
  ['monitor-2x2', 'Monitor 2×2'],
  ['screener-chart', 'Screener + chart'],
  ['chart-deep', 'Chart deep'],
  ['chart-2x2', 'Chart 2×2'],
  ['macro-board', 'Macro board'],
];

const SVG = 'http://www.w3.org/2000/svg';
const enc = new TextEncoder();
const dec = new TextDecoder();
/** Built on first use (the screener pane mounts only in some presets). */
let universe                                             = null;

/** A 24×24 glyph of a split tree: one rect per pane, 1px gaps. */
function glyph(root            )                {
  const svg = document.createElementNS(SVG, 'svg');
  svg.setAttribute('viewBox', '0 0 24 24');
  svg.setAttribute('aria-hidden', 'true');
  const walk = (n            , x        , y        , w        , h        ) => {
    if (n.type === 'pane') {
      const r = document.createElementNS(SVG, 'rect');
      r.setAttribute('x', String(x + 0.5));
      r.setAttribute('y', String(y + 0.5));
      r.setAttribute('width', String(Math.max(1, w - 1.5)));
      r.setAttribute('height', String(Math.max(1, h - 1.5)));
      svg.append(r);
      return;
    }
    let off = 0;
    n.children.forEach((c, i) => {
      const s = n.sizes[i] ;
      if (n.dir === 'row') walk(c, x + off * w, y, s * w, h);
      else walk(c, x, y + off * h, w, s * h);
      off += s;
    });
  };
  walk(root, 0, 0, 24, 24);
  return svg;
}

const depth = (n            )         => (n.type === 'pane' ? 0 : 1 + Math.max(...n.children.map(depth)));

let page      ;

function showJson(l        )       {
  const json = fw('serializeLayout')(l)          ;
  document.getElementById('sp-json') .textContent = JSON.stringify(JSON.parse(json), null, 1);
  const buttons = document.querySelectorAll                   ('#sp-presets .sp-glyph');
  buttons.forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.id === l.id)));
}

function roundTrip(l        )          {
  const back = fw('parseLayout')(fw('serializeLayout')(l));
  return JSON.stringify(back) === JSON.stringify(l);
}

async function refreshSaved()                {
  const keys = (await page.vault.keys()).filter((k        ) => k.startsWith('layout:') && k !== 'layout:last').sort();
  const lastRec = await page.vault.get('layout:last');
  const last = lastRec ? dec.decode(lastRec.bytes) : null;
  const ul = document.getElementById('sp-saved') ;
  ul.replaceChildren(
    ...keys.map((k        ) => {
      const id = k.slice(7);
      const li = el('li');
      const b = el('button', 'tc-btn', 'Load');
      b.type = 'button';
      b.addEventListener('click', () => void load(id));
      li.append(el('span', 'mono', k), el('span', '', id === last ? 'layout:last' : ''), b);
      return li;
    }),
  );
}

async function save(id        )                {
  const l         = { ...page.layout, id, name: id };
  const bytes = enc.encode(fw('serializeLayout')(l));
  const now = Date.now();
  await page.vault.put(`layout:${id}`, bytes, { rows: fw('panes')(l).length, syncedUtc: now, sourceHash: 'local' });
  await page.vault.put('layout:last', enc.encode(id), { rows: 1, syncedUtc: now, sourceHash: 'local' });
  page.log(`saved layout:${id} (${bytes.length} bytes) · layout:last = ${id}`);
  await refreshSaved();
}

async function load(id        )                {
  const rec = await page.vault.get(`layout:${id}`);
  if (!rec) return;
  const l = fw('parseLayout')(dec.decode(rec.bytes))          ;
  page.setLayout(l);
  showJson(l);
  const ok = roundTrip(l);
  document.getElementById('sp-roundtrip') .replaceChildren('Loaded ', el('b', '', `layout:${id}`), ` · parseLayout(serializeLayout(l)) deep-equals l: `, el('b', '', ok ? 'yes' : 'NO'), ` · validateLayout → `, el('b', '', JSON.stringify(fw('validateLayout')(l))), ` · ${fw('panes')(l).length} panes · depth ${depth(l.root)}`);
  page.log(`loaded layout:${id} from the vault`);
}

async function boot()                {
  page = await bootPage({
    name: 'layouts',
    layout: fw('createLayout')('macro-board'),
    drawer: 'open',
    mounters: {
      watchlist: mountWatchlist,
      matrix: mountMatrix,
      chart: (ctx) => mountChartPane(ctx, { barPx: 5, bars: 900 }),
      screener: (ctx) => mountScreener(ctx, (universe ??= screenerUniverse(2400))),
      wire: mountWire,
      yield: mountYield,
      journal: mountJournal,
    },
    extraChecks: ()               => {
      const all = PRESETS.map(([id]) => fw('createLayout')(id)          );
      const bad = all.filter((l) => !roundTrip(l) || fw('validateLayout')(l).length > 0).map((l) => l.id);
      return [{ id: 'layout-round-trip', pass: bad.length === 0, detail: bad.length ? `failed: ${bad.join(', ')}` : `all ${all.length} presets validate and round-trip through serializeLayout/parseLayout` }];
    },
  });

  // Preset glyph buttons.
  const host = document.getElementById('sp-presets') ;
  for (const [id, label] of PRESETS) {
    const b = el('button', 'sp-glyph');
    b.type = 'button';
    b.dataset.id = id;
    b.title = `@${id}`;
    b.append(glyph(fw('createLayout')(id).root), el('span', '', label));
    b.addEventListener('click', () => {
      const l = fw('createLayout')(id)          ;
      page.setLayout(l);
      showJson(l);
      page.log(`preset ${id}`);
    });
    host.append(b);
  }

  document.getElementById('sp-save-form') .addEventListener('submit', (e) => {
    e.preventDefault();
    const name = (document.getElementById('sp-save-name')                    ).value.trim().replace(/[^\w-]/g, '-') || 'untitled';
    void save(name);
  });

  page.ws.addEventListener('tc-layout-change', (e) => showJson((e                                   ).detail.layout));

  // Seed one saved layout ("Asia open": monitor 2×2 with a wire split under the chart), then
  // prove the round trip by loading the current preset back from the vault.
  const asia = fw('splitPane')(fw('createLayout')('monitor-2x2', 'asia-open'), 'c1', 'col', { type: 'pane', id: 'n1', kind: 'wire', group: 'A', props: {} }, 0.62)          ;
  await page.vault.put('layout:asia-open', enc.encode(fw('serializeLayout')({ ...asia, name: 'Asia open' })), { rows: 5, syncedUtc: Date.now(), sourceHash: 'local' });
  await save('macro-board');
  await load('macro-board');
  showJson(page.layout);
}

if (isSamplePage('layouts')) void boot();
