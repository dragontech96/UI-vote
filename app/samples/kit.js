/**
 * Shared runtime for the v2 sample pages: boots the shell, the linked workspace, the command
 * palette, the keyboard grammar, the worker pool (behind the network ledger) and the in-page
 * audit. Each page module only picks a layout preset and its pane mounters.
 *
 *   const page = await bootPage({ name: 'monitor', layout: createLayout('monitor-2x2'), mounters });
 *   window.__tc.ready / window.__tc.audit()        // ?audit=1 renders the report in the drawer
 *
 * Linking: every pane joins the page-wide `linkBus` under its id and group (tc-pane does this).
 * A pane publishes as itself; receivers are the other panes of its group (DESIGN §7.2).
 */
import { paletteItems,                  } from './data.js';
import { el, fw, missingExports, TC, tokPx } from './fw.js';

                                                                                                                                       
                                                 
                                                   
                                                                                                                                                         
                                                                                                         
                                              
                                                                                            

                                    
                    
                        
                      
               
                        
                   
                     
                     
  

                      
                                         
                            
                               
                                                 
                                                         
                                                                   
                                                                                                   
                   
 

/** What a pane mounter returns: optional hooks the page runtime calls. */
                             
                                                                                                                   
                               
                                                     
                        
                                    
                     
                           
                   
 

                           
             
                 
               
                                                   
             
 

                                                           

                              
               
                 
                                               
                                
                                                                                   
                                                     
                                                         
                                     
                                          
                                                           
 

                             
             
                       
                 
 

/** Same shape as app/audit.ts AuditReport (checks/pass/viewport), plus the page and its density. */
                                    
               
                  
                                                           
                
                       
                                                                                              
                    
 

                       
                        
                    
                                                                                                                              
                                                                                                                                        
                                                                                                                                                                                              
                                                                                                                 
                           
                                                                                                                                                                        
                 
                             
                                   
                                  
                            
                             
                                                                            
                                             
                                                                   
                                       
                                                     
                          
                                                   
                                                                                                                
                       
                                      
                                           
 

const $ =                                  (sel        ) => document.querySelector(sel)     ;
const NEXT_DENSITY                           = { dense: 'chart', chart: 'review', review: 'dense' };

function chip(label        , attrs                         = {})                                      {
  const c = document.createElement('tc-chip')                                       ;
  c.textContent = label;
  for (const [k, v] of Object.entries(attrs)) c.setAttribute(k, v);
  return c;
}

/** Radio chip row; returns a setter that syncs the selection from elsewhere. */
export function chipRow(host             , items                   , selected        , onPick                     , title                        )                      {
  const chips = items.map((v) => {
    const c = chip(v, { role: 'tab' });
    if (title) c.title = title(v);
    c.selected = v === selected;
    c.addEventListener('click', (e) => {
      e.stopPropagation();
      chips.forEach((x, i) => (x.selected = items[i] === v));
      onPick(v);
    });
    host.append(c);
    return c;
  });
  return (v) => chips.forEach((c, i) => (c.selected = items[i] === v));
}

export function toggleChip(label        , on         , onChange                       , title         )                                      {
  const c = chip(label, { toggle: '' });
  c.selected = on;
  if (title) c.title = title;
  c.addEventListener('change', () => onChange(c.selected));
  return c;
}

export function nextFrame()                {
  return new Promise((r) => requestAnimationFrame(() => r()));
}

export async function bootPage(opts             )                {
  const params = new URLSearchParams(location.search);
  const shell = $               ('tc-shell');
  const ws = $('#sp-ws');
  const logEl = document.getElementById('sp-log');

  // ── Infrastructure: network ledger (record mode, guard installed), worker pool, vault ──
  const ledger = new TC.NetworkLedger({ mode: 'record' });
  TC.installNetworkGuard(window, ledger);
  const pool = TC.createComputePool();
  const vault = new TC.MemoryVault();
  const strip = $                                           ('tc-status-strip');
  if (strip?.pill) strip.pill.pool = pool;

  // The page-wide bus (flushed once per frame by dom/raf.ts) and focus registry (mirrored onto
  // data-active-pane / data-armed by dom/focus-dom.ts). tc-pane joins the bus by itself.
  const bus      = fw('linkBus');
  const focus = fw('focus');
  fw('mirrorFocus')();

  const handles = new Map                    ();
  let layout = opts.layout;

  function log(text        )       {
    if (!logEl) return;
    const li = document.createElement('li');
    const d = new Date();
    li.textContent = `${String(d.getUTCHours()).padStart(2, '0')}:${String(d.getUTCMinutes()).padStart(2, '0')}:${String(d.getUTCSeconds()).padStart(2, '0')}  ${text}`;
    logEl.prepend(li);
    while (logEl.children.length > 14) logEl.lastElementChild .remove();
  }

  const paneEl = (id        ) => document.getElementById(id)                 ;
  const activeId = ()                => focus.holders().pane;

  function activate(id        )       {
    const p = paneEl(id);
    if (p) p.activate();
  }

  function setTopSymbol(sym        , detail = '')       {
    const s = document.getElementById('sp-symbol');
    if (s) s.textContent = sym;
    const d = document.getElementById('sp-symbol-detail');
    if (d) d.textContent = detail;
  }

  // ── Workspace: tc-workspace renders the split tree; we fill each pane on tc-pane-mount ──
  function onMount(e       )       {
    const { id, kind, pane, props } = (e                                                                                                               ).detail;
    const node = (fw('findPane')                                              )(layout, id);
    // A pane without an explicit density resolves from its kind (DESIGN §6).
    if (!pane.hasAttribute('data-density')) {
      const d = (fw('resolveDensity')                                                )(kind, node?.density ?? null);
      if (TC.setDensity) TC.setDensity(pane, d);
      else pane.setAttribute('data-density', d);
    }
    if (kind === 'wire') bus.mute(id, 'interval', true);
    const h = opts.mounters[kind]?.({ id, kind, pane, props: { ...(node?.props ?? {}), ...(props ?? {}) }, page });
    handles.set(id, h ?? {});
  }
  function onUnmount(e       )       {
    const { id } = (e                               ).detail;
    handles.get(id)?.destroy?.();
    handles.delete(id);
  }
  ws.addEventListener('tc-pane-mount', onMount);
  ws.addEventListener('tc-pane-unmount', onUnmount);
  ws.addEventListener('tc-layout-change', (e) => {
    layout = (e                                   ).detail.layout;
  });
  ws.addEventListener('tc-link-change', (e) => {
    const { id, group } = (e                                             ).detail;
    if (!id) return;
    try {
      layout = fw('setGroup')(layout, id, group);
    } catch {
      // Pane not in the layout model (should not happen); the bus already has the truth.
    }
    log(`${id} → ${group ? `group ${group}` : 'unlinked'}`);
  });
  ws.addEventListener('tc-pane-activate', (e) => {
    const id = (e                               ).detail.id;
    try {
      layout = fw('setActive')(layout, id);
    } catch {
      // ignore panes outside the model
    }
    const sym = handles.get(id)?.symbol?.();
    if (sym) setTopSymbol(sym);
    const d = document.getElementById('sp-active');
    if (d) d.textContent = id;
  });

  // Panes whose id survives a layout change keep their element and content; the workspace
  // sends tc-pane-unmount for the others (that is where handles are destroyed).
  function setLayout(l        )       {
    layout = l;
    (ws                                    ).layout = l;
    activate(l.active);
    const name = document.getElementById('sp-layout');
    if (name) name.textContent = l.id;
  }

  // ── Linking helpers used by the palette and keyboard ──
  function applySymbol(id        , sym        )       {
    handles.get(id)?.onSymbol?.(sym);
    const n = bus.publish('symbol', sym, id);
    log(`${id} → symbol ${sym} (${n} linked pane${n === 1 ? '' : 's'})`);
  }
  function applyInterval(id        , tf                             )       {
    handles.get(id)?.onInterval?.(tf);
    const n = bus.publish('interval', tf, id);
    log(`${id} → interval ${tf.n}${tf.unit} (${n} linked)`);
  }
  function setGroup(id        , g       )       {
    const p = paneEl(id);
    if (p) p.group = g; // tc-pane re-joins the bus and emits tc-link-change
    else bus.join(id, g);
  }

  const panesInOrder = ()             => fw('panes')(layout);

  function chartTarget()                    {
    const a = activeId();
    if (a && handles.get(a)?.addKeyLevel) return handles.get(a) ;
    const g = a ? bus.groupOf(a) : null;
    for (const p of panesInOrder()) if (p.kind === 'chart' && (g === null || p.group === g) && handles.get(p.id)?.addKeyLevel) return handles.get(p.id) ;
    return null;
  }

  let splitSeq = 0;
  function splitNew(kind          , props                                           )       {
    const a = activeId() ?? layout.active;
    const g = bus.groupOf(a);
    const id = `${kind[0]}${++splitSeq}x`;
    try {
      const next = fw('splitPane')(layout, a, 'row', { type: 'pane', id, kind, group: g, props }, 0.5);
      setLayout({ ...next, active: id });
      log(`split ${a} → new ${kind} pane ${id}`);
    } catch (err) {
      log(`split refused: ${(err         ).message}`);
    }
  }

  // ── Effects from the keyboard grammar (DESIGN §8.2) and from palette commands ──
  function effect(fx                                        )       {
    const a = activeId();
    switch (fx.type) {
      case 'joinGroup':
        if (a) setGroup(a, fx.group         );
        break;
      case 'cycleGroup':
        if (a) paneEl(a)?.cycleGroup();
        break;
      case 'cycleDensity': {
        const p = a ? paneEl(a) : null;
        if (!p) break;
        const cur = ((TC.densityOf?.(p) ?? p.getAttribute('data-density')) || 'dense')           ;
        const next = NEXT_DENSITY[cur];
        if (TC.setDensity) TC.setDensity(p, next);
        else p.setAttribute('data-density', next);
        log(`${a} density → ${next}`);
        break;
      }
      case 'focusPane': {
        const p = panesInOrder()[(fx.n          ) - 1];
        if (p) paneEl(p.id)?.focus();
        break;
      }
      case 'activatePane':
        activate(fx.pane          );
        break;
      case 'toggleRail':
        shell.toggleRail();
        break;
      case 'toggleDrawer':
        shell.toggleDrawer();
        break;
      case 'dropKeyLevel':
      case 'createAlert': {
        const t = chartTarget();
        if (!t?.addKeyLevel || !t.focusPrice) break;
        const price = t.focusPrice();
        t.addKeyLevel(price);
        log(`${fx.type === 'createAlert' ? 'alert' : 'key level'} at ${TC.fmtNum(price, { dp: 2 })}`);
        break;
      }
      case 'crosshairLock':
        log('crosshair lock (sample: logged only)');
        break;
      case 'saveLayout': {
        const id = `${layout.id}-saved`;
        void vault.put(`layout:${id}`, new TextEncoder().encode(fw('serializeLayout')({ ...layout, id })), { rows: fw('panes')(layout).length, syncedUtc: Date.now(), sourceHash: 'local' }).then(() => vault.put('layout:last', new TextEncoder().encode(id), { rows: 1, syncedUtc: Date.now(), sourceHash: 'local' }));
        log(`saved layout:${id} to the vault`);
        break;
      }
    }
  }

  // ── Command palette ──
  const palette = document.createElement('tc-command-palette')                   ;
  palette.items = paletteItems();
  palette.mru = ['ES1!', 'monitor-2x2', 'view:screener'];
  shell.append(palette);

  function runItem(item             , newPane         )       {
    const a = activeId() ?? layout.active;
    if (item.kind === 'ticker') {
      if (newPane) splitNew('chart', { symbol: item.id });
      else applySymbol(a, item.id);
      setTopSymbol(item.id, item.hint ?? '');
    } else if (item.id.startsWith('interval:')) {
      const tf = TC.parseTimeframe(item.label) ?? TC.parseTimeframe(item.id.slice(9));
      if (tf) applyInterval(a, tf);
    } else if (item.kind === 'view') {
      const page = { 'view:screener': 'screener.html', 'view:monitor': 'monitor.html', 'view:chart': 'chart.html' }[item.id];
      const kind = { 'view:matrix': 'matrix', 'view:yield': 'yield', 'view:wire': 'wire', 'view:journal': 'journal', 'view:calendar': 'journal', 'view:metrics': 'metrics' }[item.id]                        ;
      if (page && !newPane) location.href = `./${page}`;
      else splitNew(kind ?? 'chart', {});
    } else if (item.kind === 'layout') {
      if (item.id.startsWith('saved:')) void loadSaved(item.id.slice(6));
      else setLayout(fw('createLayout')(item.id));
    } else {
      const cmd                             = {
        'cmd:link-a': () => effect({ type: 'joinGroup', group: 'A' }),
        'cmd:link-b': () => effect({ type: 'joinGroup', group: 'B' }),
        'cmd:link-c': () => effect({ type: 'joinGroup', group: 'C' }),
        'cmd:link-d': () => effect({ type: 'joinGroup', group: 'D' }),
        'cmd:unlink': () => effect({ type: 'joinGroup', group: null }),
        'cmd:cycle-group': () => effect({ type: 'cycleGroup' }),
        'cmd:density': () => effect({ type: 'cycleDensity' }),
        'cmd:key-level': () => effect({ type: 'dropKeyLevel' }),
        'cmd:alert': () => effect({ type: 'createAlert' }),
        'cmd:drawer': () => effect({ type: 'toggleDrawer' }),
        'cmd:rail': () => effect({ type: 'toggleRail' }),
        'cmd:save': () => effect({ type: 'saveLayout' }),
        'cmd:crosshair-lock': () => effect({ type: 'crosshairLock' }),
        'cmd:reset-zoom': () => {
          for (const h of handles.values()) h.resetView?.();
        },
      };
      cmd[item.id]?.();
    }
    log(`palette ${newPane ? '⇧↵' : '↵'} ${item.kind} ${item.label}`);
  }

  async function loadSaved(id        )                {
    const rec = await vault.get(`layout:${id}`);
    if (!rec) {
      log(`layout:${id} not in the vault (save one first: ⌘⇧S)`);
      return;
    }
    setLayout(fw('parseLayout')(new TextDecoder().decode(rec.bytes)));
  }

  // A pane header's ⋯ button: make that pane active, then offer the commands that act on it.
  ws.addEventListener('tc-pane-menu', (e) => {
    const id = (e                               ).detail.id;
    paneEl(id)?.activate?.();
    palette.open('command', '');
    log(`${id} menu → commands`);
  });

  palette.addEventListener('tc-palette-run', (e) => {
    const { item, newPane } = (e                                                        ).detail;
    runItem(item, newPane);
  });

  // Keyboard: the framework adapter dispatches tc-kb effects (the palette listens to them).
  // installKeyboard applies activatePane, focusPane, joinGroup, cycleGroup, cycleDensity and the
  // rail/drawer toggles itself; the page handles the rest (key level, alert, save, crosshair lock).
  const BUILT_IN = new Set(['activatePane', 'focusPane', 'joinGroup', 'cycleGroup', 'cycleDensity', 'toggleRail', 'toggleDrawer']);
  fw('installKeyboard')(document, {
    onEffect: (fx                                        ) => {
      if (BUILT_IN.has(fx.type)) {
        if (fx.type === 'cycleDensity') {
          const a = activeId();
          const p = a ? paneEl(a) : null;
          if (p) log(`${a} density → ${TC.densityOf(p)}`);
        }
        return;
      }
      effect(fx);
    },
  });
  document.getElementById('sp-palette-btn')?.addEventListener('click', () => palette.open('all', ''));
  document.getElementById('sp-rail-toggle')?.addEventListener('click', () => shell.toggleRail());
  document.getElementById('sp-drawer-toggle')?.addEventListener('click', () => shell.toggleDrawer());

  // ── Top bar: freshness (live socket, 12s since the last sync) ──
  const fresh = document.getElementById('sp-fresh')                                                             ;
  if (fresh) {
    fresh.source = { lastSyncMs: Date.now() - 12_000, barIntervalMs: 60_000, liveSocket: true, online: true, feedPaused: false };
    fresh.vault = vault;
  }

  // ── Indicator compute through the worker pool, inside the local-only zone ──
  function compute(kind                                   , values              , period        )                        {
    const job = pool.submit({ kind, label: `${kind === 'indicator.sma' ? 'SMA' : 'RSI'} ${period}`, input: { values, period }, transfer: [values.buffer] });
    return ledger.withLocalZone('indicator', () => job.result                         );
  }

  const scenarios                                         = {
    warmup: () => Promise.all(Array.from({ length: pool.stats().size }, () => pool.submit({ kind: 'demo.sleep', label: 'Warm-up', input: { ms: 40, steps: 1 } }).result)),
    'pill-80': () => pool.submit({ kind: 'demo.sleep', label: 'Sleep 80ms', input: { ms: 80, steps: 4 } }).result.catch(() => undefined),
    'pill-400': () => pool.submit({ kind: 'demo.sleep', label: 'Sleep 450ms', input: { ms: 450, steps: 10 } }).result.catch(() => undefined),
    ...opts.scenarios,
  };
  const scenario = (name        ) => {
    const f = scenarios[name];
    if (!f) return Promise.reject(new Error(`unknown scenario "${name}"`));
    return f();
  };

  const page       = {
    name: opts.name,
    bus,
    pool,
    ledger,
    vault,
    shell,
    ws,
    palette,
    get layout() {
      return layout;
    },
    set layout(l        ) {
      layout = l;
    },
    setLayout,
    handles,
    pane: paneEl,
    activeId,
    activate,
    applySymbol,
    applyInterval,
    setGroup,
    runItem,
    log,
    setTopSymbol,
    compute,
    ready: Promise.resolve(),
    audit: () => runSampleAudit(page, scenario, opts),
    scenario,
  };

  if (opts.drawer) shell.toggleDrawer(opts.drawer);
  setLayout(layout);
  page.ready = nextFrame().then(nextFrame);
  (window                               ).__tc = { ready: page.ready, audit: page.audit, scenario, page };

  if (params.get('audit') === '1') {
    void page.ready.then(() => setTimeout(() => void page.audit().then((r) => {
      shell.toggleDrawer('open');
      const host = document.getElementById('sp-audit');
      if (host) host.replaceChildren(renderAudit(r));
    }), 600));
  }
  return page;
}

// ── In-page audit (DESIGN §11.3) ───────────────────────────────────────────────

function channels(s        )                                          {
  const m = /^rgba?\(([^)]+)\)$/i.exec(s.trim());
  if (!m) return null;
  const p = m[1] .split(/[\s,/]+/).filter(Boolean).map(Number);
  return [p[0] , p[1] , p[2] , p[3] ?? 1];
}

async function runSampleAudit(page      , scenario                                 , opts             )                             {
  const checks               = [];

  // 1. No background at 0,0,0 and no text at 255,255,255, by computed style.
  let darkBg = 0;
  let lightFg = 0;
  const offenders           = [];
  for (const e of [document.documentElement, ...document.querySelectorAll('body, body *')]) {
    const cs = getComputedStyle(e);
    const bg = channels(cs.backgroundColor);
    const fg = channels(cs.color);
    if (bg && bg[3] > 0 && bg[0] === 0 && bg[1] === 0 && bg[2] === 0) {
      darkBg++;
      if (offenders.length < 4) offenders.push(`${e.tagName.toLowerCase()} bg`);
    }
    if (fg && fg[0] === 255 && fg[1] === 255 && fg[2] === 255 && e.textContent?.trim()) {
      lightFg++;
      if (offenders.length < 4) offenders.push(`${e.tagName.toLowerCase()} text`);
    }
  }
  checks.push({ id: 'no-pure-000-or-fff', pass: darkBg + lightFg === 0, detail: `${darkBg} backgrounds at 0,0,0 · ${lightFg} text at 255,255,255${offenders.length ? ` (${offenders.join(', ')})` : ''}` });

  // 2. Single-holder cues.
  const activeN = document.querySelectorAll('[data-active-pane]').length;
  const armedN = document.querySelectorAll('[data-armed]').length;
  checks.push({ id: 'single-active-pane', pass: activeN <= 1, detail: `${activeN} [data-active-pane]` });
  checks.push({ id: 'single-armed', pass: armedN <= 1, detail: `${armedN} [data-armed]` });

  // 3. Zero document scroll; the shell is 100vh.
  const de = document.documentElement;
  checks.push({ id: 'zero-document-scroll', pass: de.scrollHeight <= innerHeight + 1 && de.scrollWidth <= innerWidth + 1, detail: `document ${de.scrollWidth}×${de.scrollHeight} in ${innerWidth}×${innerHeight}` });

  // 4. No blocking overlay; the palette never dims (open it, then look for a full-viewport layer).
  const wasOpen = page.palette.isOpen;
  if (!wasOpen) page.palette.open('all', '');
  await nextFrame();
  let blocking = 0;
  for (const e of document.querySelectorAll('body *')) {
    const cs = getComputedStyle(e);
    if (cs.position !== 'fixed' && cs.position !== 'absolute') continue;
    const r = e.getBoundingClientRect();
    if (r.width >= innerWidth * 0.95 && r.height >= innerHeight * 0.95 && cs.pointerEvents !== 'none' && cs.visibility !== 'hidden') blocking++;
  }
  const pr = page.palette.getBoundingClientRect();
  checks.push({ id: 'palette-never-dims', pass: blocking === 0 && pr.width > 0 && pr.width <= Math.min(560, innerWidth * 0.92) + 1, detail: `${blocking} full-viewport layers with the palette open; palette ${Math.round(pr.width)}×${Math.round(pr.height)} at top ${Math.round(pr.top)}px` });
  if (!wasOpen) page.palette.close();

  // 5. Density follows the task: --row-h per pane, measured rows where a table exists.
  const rows           = [];
  let densityOk = true;
  for (const p of document.querySelectorAll             ('tc-pane')) {
    const d = p.getAttribute('data-density') ?? 'inherited';
    const rowH = tokPx('--row-h', p);
    const expected = { dense: 26, chart: 32, review: 40 }[d           ];
    const tr = p.querySelector('tc-table tbody tr[data-index]');
    const measured = tr ? Math.round(tr.getBoundingClientRect().height) : null;
    if (expected !== undefined && rowH !== expected) densityOk = false;
    if (expected !== undefined && measured !== null && Math.abs(measured - expected) > 1) densityOk = false;
    rows.push(`${p.id}:${d} --row-h ${rowH}${measured !== null ? ` tr ${measured}` : ''}`);
  }
  checks.push({ id: 'density-per-pane', pass: densityOk, detail: rows.join(' · ') });

  // 6. Main-area fraction (1440×900: ≥ 69% drawer open, ≥ 88% collapsed).
  const main = document.querySelector('[data-area="main"]')?.getBoundingClientRect();
  if (main) {
    const frac = (main.width * main.height) / (innerWidth * innerHeight);
    const need = page.shell.drawer === 'collapsed' ? 0.88 : 0.69;
    checks.push({ id: 'main-area-fraction', pass: innerWidth === 1440 && innerHeight === 900 ? frac >= need - 0.005 : null, detail: `${(frac * 100).toFixed(1)}% (drawer ${page.shell.drawer}; bound ${need * 100}% at 1440×900)` });
  }

  // 7. Focus ring: needs a real Tab key press; logged for the owner.
  checks.push({ id: 'cyan-focus-ring', pass: null, detail: 'press Tab: the focused pane shows a 2px --accent-cyan ring (manual)' });

  // 8. Zero network during local compute scenarios.
  const local = opts.localScenarios ?? [];
  if (local.length) {
    await scenario('warmup');
    await nextFrame();
    const start = performance.now();
    const v0 = page.ledger.violations().length;
    const a0 = page.ledger.attempts().length;
    for (const n of local) await scenario(n);
    await nextFrame();
    const res = performance.getEntriesByType('resource').filter((e) => e.startTime >= start).length;
    const v = page.ledger.violations().length - v0;
    const at = page.ledger.attempts().length - a0;
    checks.push({ id: 'zero-network-local-compute', pass: res + v + at === 0, detail: `${local.join(', ')}: ${res} resource entries, ${at} guarded attempts, ${v} zone violations` });
  }

  if (opts.extraChecks) checks.push(...(await opts.extraChecks()));
  if (missingExports.length) checks.push({ id: 'framework-exports', pass: false, detail: `missing from src/index.ts: ${missingExports.join(', ')}` });

  return {
    page: page.name,
    density: document.documentElement.getAttribute('data-density') ?? 'dense',
    viewport: { width: innerWidth, height: innerHeight, dpr: devicePixelRatio },
    pass: checks.every((c) => c.pass !== false),
    checks,
    missing: [...missingExports],
  };
}

function renderAudit(r                   )              {
  const sec = el('section', 'sp-audit');
  sec.setAttribute('data-pass', String(r.pass));
  sec.append(el('h3', 'sp-drawer__h', `Audit · ${r.pass ? 'PASS' : 'FAIL'} · ${r.page} · ${r.viewport.width}×${r.viewport.height} @${r.viewport.dpr}×`));
  const ul = el('ul', 'sp-audit__list');
  for (const c of r.checks) {
    const li = el('li');
    li.setAttribute('data-pass', String(c.pass));
    li.append(el('span', 'sp-audit__verdict mono', c.pass === null ? 'LOG' : c.pass ? 'PASS' : 'FAIL'), el('span', 'sp-audit__id mono', c.id), el('span', 'sp-audit__detail', c.detail));
    ul.append(li);
  }
  sec.append(ul);
  return sec;
}
