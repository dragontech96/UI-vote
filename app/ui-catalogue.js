/**
 * ui-catalogue: the one source of truth for the two-box UI switcher (plan ui-switch-r3-agy-neon-high §1).
 * Styles, their pages, the shared Report & Compare pages, the cross-style fallback rule, the router's query
 * resolution and the switcher markup. A pure leaf module: no imports, no DOM, no colour literals. Consumed by
 * app/ui-switch.ts (router), app/hybrid-b/kit/hb-kit.ts (generated pages), scripts/sync-ui-switch.ts
 * (hand-written pages) and the tests.
 */

                                       
                                           
                                                                  

                            
                      
                         
                                 
                        
 

                             
                       
                         
                          
                         
                                       
 

function stylePages(folder        , ids                                        )              {
  return ids.map(([id, label]) => ({ id, label, path: `${folder}/${id}.html` }));
}

const COMMON                                         = [
  ['index', '索引 Index'],
  ['short-selling', '大市沽空 Short selling'],
  ['monitor', '監察 Monitor'],
  ['screener', '篩選 Screener'],
];

const A_B_EXTRA                                         = [
  ['chart', '圖表 Chart'],
  ['palette', '命令 Palette'],
  ['layouts', '版面 Layouts'],
];

const HB_EXTRA                                         = [
  ['futures', '期指未平倉 Futures OI'],
  ['chain', 'T型報價 T-quote'],
  ['split', '分屏 Split'],
];

/** The three styles in box order: A, B, Hybrid B. */
export const STYLES                        = [
  { id: 'a', label: 'A 風格 Style A', folder: 'samples', index: 'samples/index.html', pages: stylePages('samples', [...COMMON, ...A_B_EXTRA]) },
  { id: 'b', label: 'B 原版 Style B', folder: 'prototypes', index: 'prototypes/index.html', pages: stylePages('prototypes', [...COMMON, ...A_B_EXTRA]) },
  { id: 'hb', label: '混合 B Hybrid B', folder: 'hybrid-b', index: 'hybrid-b/index.html', pages: stylePages('hybrid-b', [...COMMON, ...HB_EXTRA]) },
];

export const EVAL_GROUP_LABEL = '評估 Report & Compare';

/** Report and the two compare pages: listed in every Page box under EVAL_GROUP_LABEL. */
export const EVAL_PAGES                                                       = [
  { id: '@report', label: '報告 Report', path: 'report/index.html' },
  { id: '@compare-hb', label: '三方對照 Compare (3-way)', path: 'hybrid-b/compare.html' },
  { id: '@compare-b', label: 'A/B 對照 Compare (A/B)', path: 'prototypes/compare.html' },
];

/**
 * The closest counterpart when the target style has no page with the same id, so a style change keeps you on the
 * same kind of page (owner 2026-12-21: never reset to the index). The index is only a last resort.
 */
export const FALLBACK_TWINS                                                             = {
  // Hybrid B only → A / B
  split: { a: 'samples/monitor.html', b: 'prototypes/monitor.html' },
  futures: { a: 'samples/chart.html', b: 'prototypes/chart.html' },
  chain: { a: 'samples/screener.html', b: 'prototypes/screener.html' },
  // A / B only → Hybrid B
  chart: { hb: 'hybrid-b/futures.html' },
  palette: { hb: 'hybrid-b/monitor.html' },
  layouts: { hb: 'hybrid-b/split.html' },
  // Compare pages: Style A has none, so it opens the A/B compare
  '@compare-hb': { a: 'prototypes/compare.html', b: 'prototypes/compare.html', hb: 'hybrid-b/compare.html' },
  '@compare-b': { a: 'prototypes/compare.html', b: 'prototypes/compare.html', hb: 'hybrid-b/compare.html' },
};

                             
                                       
                       
                              
                        
                               
 

/** Every committed page that carries the switcher (24). */
export const ALL_SWITCH_PAGES                        = [
  ...STYLES.flatMap((s) => s.pages.map((p) => ({ rel: `app/${p.path}`, style: s.id, page: p.id, scriptFree: s.id !== 'a' }))),
  { rel: 'app/prototypes/compare.html', style: 'b', page: '@compare-b', scriptFree: true },
  { rel: 'app/hybrid-b/compare.html', style: 'hb', page: '@compare-hb', scriptFree: true },
  { rel: 'app/report/index.html', style: 'eval', page: '@report', scriptFree: true },
];

/** Legacy r2 target (`?to=`): one family folder, one `.html` file, an optional `#fragment`. */
export const TARGET_RE = /^(?:samples|hybrid-b|prototypes|report)\/[a-z0-9-]+\.html(?:#[a-z0-9-]+)?$/i;

export function isUiStyle(s                           )               {
  return s === 'a' || s === 'b' || s === 'hb';
}

function styleOf(id         )             {
  return STYLES.find((s) => s.id === id) ;
}

function evalPage(id        )                        {
  return EVAL_PAGES.find((p) => p.id === id);
}

function isKnownPage(id        )          {
  return !!evalPage(id) || STYLES.some((s) => s.pages.some((p) => p.id === id));
}

/** The page `page` in style `style`: exact id → semantic twin → the style's index. */
export function resolveStylePage(style         , page        )         {
  const s = styleOf(style);
  return s.pages.find((p) => p.id === page)?.path ?? FALLBACK_TWINS[page]?.[style] ?? s.index;
}

/**
 * The router's target for a query string (path relative to `app/`), or null when the query is invalid.
 * New form: `style`, `page`, `from=<style>:<page>`; legacy form: `to`.
 */
export function resolveSwitchTarget(search        )                {
  const q = new URLSearchParams(search);
  const style = q.get('style') || null;
  const page = q.get('page') || null;
  if (style === null && page === null && !q.has('style') && !q.has('page')) {
    const to = q.get('to');
    return to !== null && TARGET_RE.test(to) ? to : null;
  }
  if (style !== null && !isUiStyle(style)) return null;
  if (page !== null && !isKnownPage(page)) return null;
  const [fromStyle = null, fromPage = null] = (q.get('from') ?? '').split(':', 2).map((v) => v || null);

  if (page !== null) {
    const ev = evalPage(page);
    if (ev) {
      if (page !== fromPage || style === null || style === fromStyle) return ev.path;
      return resolveStylePage(style           , page);
    }
    const target = style ?? (isUiStyle(fromStyle) ? fromStyle : null);
    return target === null ? null : resolveStylePage(target           , page);
  }
  return style !== null ? styleOf(style           ).index : null;
}

                               
                                                                                                                   
                 
                                                                                       
                     
                                                                                           
               
                                                                                        
                         
 

function esc(s        )         {
  return s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
}

/**
 * The script-free two-box switcher: a GET form to the router with Style and Page selects and one Go button.
 * The Page box lists the shown style's pages, then the Report & Compare group.
 */
export function renderUiSwitch(o              )         {
  const shown                 = isUiStyle(o.style) ? o.style : o.defaultStyle ?? null;
  const opt = (value        , label        , selected         , disabled = false)         =>
    `      <option value="${esc(value)}"${selected ? ' selected' : ''}${disabled ? ' disabled' : ''}>${esc(label)}</option>\n`;
  const styleOpts =
    (shown === null ? opt('', '選擇風格 Style…', true, true) : '') +
    STYLES.map((s) => opt(s.id, s.label, s.id === shown)).join('');
  const own = shown === null ? '' :
    `    <optgroup label="${esc(styleOf(shown).label)}">\n` +
    styleOf(shown).pages.map((p) => opt(p.id, p.label, p.id === o.page || (o.page === '@landing' && p.id === 'index'))).join('') +
    `    </optgroup>\n`;
  const evals =
    `    <optgroup label="${esc(EVAL_GROUP_LABEL)}">\n` +
    EVAL_PAGES.map((p) => opt(p.id, p.label, p.id === o.page)).join('') +
    `    </optgroup>\n`;
  return (
    `<form class="ui-switch" method="get" action="${esc(o.action)}" target="_top" data-ui-style="${o.style}" data-ui-page="${esc(o.page)}">\n` +
    `  <input type="hidden" name="from" value="${esc(`${o.style}:${o.page}`)}">\n` +
    `  <label class="ui-switch-l" for="ui-style">風格<span class="ui-switch-en"> Style</span></label>\n` +
    `  <select class="ui-switch-s" id="ui-style" name="style" autocomplete="off">\n` +
    styleOpts.replace(/^ {6}/gm, '    ') +
    `  </select>\n` +
    `  <label class="ui-switch-l" for="ui-page">頁面<span class="ui-switch-en"> Page</span></label>\n` +
    `  <select class="ui-switch-p" id="ui-page" name="page" autocomplete="off">\n` +
    own +
    evals +
    `  </select>\n` +
    `  <button class="ui-switch-go" type="submit">Go</button>\n` +
    `</form>`
  );
}
