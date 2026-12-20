/**
 * Layouts are data (DESIGN §7.2): a split tree of panes. `row` = side by side, `col` = stacked;
 * each split's sizes sum to 1, every size ≥ MIN_SIZE, ≤ 16 panes, ≤ 4 nested splits.
 * Every function is immutable: it returns new objects and leaves its inputs unchanged.
 * Saved layouts live in the Vault under `layout:<id>` (serialized) and `layout:last` (id).
 */
                                                              
                                                       

                                                                                                                                       
export const PANE_KINDS                      = Object.freeze(['chart', 'watchlist', 'screener', 'matrix', 'wire', 'metrics', 'yield', 'calendar', 'journal', 'notes']);

                           
               
             
                 
                   
                                                                         
                    
                                                   
 

                            
                
                                           
                     
                  
                         
 

                                              

                         
       
             
               
                   
                               
                 
 

export class LayoutError extends Error {
  constructor(message        ) {
    super(message);
    this.name = 'LayoutError';
  }
}

export const MIN_SIZE = 0.1;
export const MAX_PANES = 16;
export const MAX_DEPTH = 4;

                                                                                                     
export const PRESET_IDS                      = Object.freeze(['monitor-2x2', 'screener-chart', 'chart-deep', 'chart-2x2', 'macro-board']);

/** Vault key for a saved layout, and the key that remembers the last one. */
export const layoutKey = (id        )         => `layout:${id}`;
export const LAST_LAYOUT_KEY = 'layout:last';

const DENSITY_LIST                    = ['dense', 'chart', 'review'];
const GROUPS                     = ['A', 'B', 'C', 'D', null];

const pane = (id        , kind          , group           , props                    = {})           => ({ type: 'pane', id, kind, group, props });
const split = (dir               , sizes          , children              )            => ({ type: 'split', dir, sizes, children });

const PRESET_NAMES                           = {
  'monitor-2x2': 'Monitor 2×2',
  'screener-chart': 'Screener + chart',
  'chart-deep': 'Chart deep-dive',
  'chart-2x2': 'Charts 2×2',
  'macro-board': 'Macro board',
};

function presetTree(preset          )                                       {
  switch (preset) {
    case 'monitor-2x2':
      return {
        root: split('col', [0.5, 0.5], [
          split('row', [0.5, 0.5], [pane('w1', 'watchlist', 'A'), pane('w2', 'watchlist', 'B', { universe: 'macro' })]),
          split('row', [0.5, 0.5], [pane('m1', 'matrix', 'A'), pane('c1', 'chart', 'A')]),
        ]),
        active: 'w1',
      };
    case 'screener-chart':
      return { root: split('row', [0.6, 0.4], [pane('s1', 'screener', 'A'), pane('c1', 'chart', 'A')]), active: 's1' };
    case 'chart-deep':
      return { root: pane('c1', 'chart', 'A', { indicators: 'rsi' }), active: 'c1' };
    case 'chart-2x2':
      return {
        root: split('col', [0.5, 0.5], [
          split('row', [0.5, 0.5], [pane('c1', 'chart', 'A'), pane('c2', 'chart', 'A')]),
          split('row', [0.5, 0.5], [pane('c3', 'chart', 'A'), pane('c4', 'chart', 'A')]),
        ]),
        active: 'c1',
      };
    case 'macro-board':
      return {
        root: split('col', [0.6, 0.4], [split('row', [0.5, 0.5], [pane('m1', 'matrix', 'A'), pane('y1', 'yield', 'B')]), pane('n1', 'wire', 'A')]),
        active: 'm1',
      };
    default:
      throw new LayoutError(`unknown preset "${String(preset)}"`);
  }
}

/** A fresh layout from a preset; `id` defaults to the preset id. */
export function createLayout(preset          , id         = preset)         {
  const { root, active } = presetTree(preset);
  return { v: 2, id, name: PRESET_NAMES[preset], root, active };
}

/** Panes in reading order (depth-first, left/top first). */
export function panes(layout        )             {
  const out             = [];
  const visit = (n            ) => {
    if (n.type === 'pane') out.push(n);
    else n.children.forEach(visit);
  };
  visit(layout.root);
  return out;
}

export function findPane(layout        , id        )                  {
  return panes(layout).find((p) => p.id === id) ?? null;
}

// ── Tree helpers (structural copies only along the changed path) ─────────────

const clonePane = (p          )           => {
  const out           = { type: 'pane', id: p.id, kind: p.kind, group: p.group, props: { ...p.props } };
  if (p.density !== undefined) out.density = p.density;
  return out;
};

function cloneNode(n            )             {
  return n.type === 'pane' ? clonePane(n) : split(n.dir, [...n.sizes], n.children.map(cloneNode));
}

/** Replaces the pane `id` with `fn(pane)` (or removes it when fn returns null). Returns [newRoot, found]. */
function mapPane(n            , id        , fn                                    )                               {
  if (n.type === 'pane') return n.id === id ? [fn(clonePane(n)), true] : [clonePane(n), false];
  let found = false;
  const kids               = [];
  const sizes           = [];
  n.children.forEach((c, i) => {
    const [next, f] = found ? [cloneNode(c), false] : mapPane(c, id, fn);
    found ||= f;
    if (next) {
      kids.push(next);
      sizes.push(n.sizes[i] );
    }
  });
  if (kids.length === 0) return [null, found];
  if (kids.length === 1) return [kids[0] , found];
  return [split(n.dir, kids.length === n.children.length ? sizes : clampSizes(sizes), kids), found];
}

function withRoot(layout        , root            , active = layout.active)         {
  return { v: 2, id: layout.id, name: layout.name, root, active };
}

function checked(layout        )         {
  const errors = validateLayout(layout);
  if (errors.length) throw new LayoutError(errors.join('; '));
  return layout;
}

function requirePane(layout        , id        )       {
  if (!findPane(layout, id)) throw new LayoutError(`no pane "${id}"`);
}

// ── Edits ────────────────────────────────────────────────────────────────────

/** Replaces `paneId` with a `dir` split: the existing pane keeps `ratio` (default 0.5), `newPane` gets 1 − ratio, after it. */
export function splitPane(layout        , paneId        , dir               , newPane          , ratio = 0.5)         {
  requirePane(layout, paneId);
  const [root] = mapPane(layout.root, paneId, (p) => split(dir, [ratio, 1 - ratio], [p, clonePane(newPane)]));
  return checked(withRoot(layout, root ));
}

/** Removes a pane, collapsing a split left with one child. The last pane cannot be removed. */
export function removePane(layout        , paneId        )         {
  requirePane(layout, paneId);
  if (layout.root.type === 'pane') throw new LayoutError('cannot remove the last pane');
  const [root] = mapPane(layout.root, paneId, () => null);
  const next = withRoot(layout, root );
  if (next.active === paneId) next.active = panes(next)[0] .id;
  return checked(next);
}

/**
 * Sets the sizes of the split at `path` (child indices from the root). Sizes are normalised to 1,
 * then any size under MIN_SIZE is raised to it and the rest share the remainder proportionally.
 */
export function resizeSplit(layout        , path          , sizes          )         {
  const root = cloneNode(layout.root);
  let node             = root;
  for (const i of path) {
    if (node.type !== 'split' || !node.children[i]) throw new LayoutError(`no split at path [${path.join(', ')}]`);
    node = node.children[i] ;
  }
  if (node.type !== 'split') throw new LayoutError(`no split at path [${path.join(', ')}]`);
  if (sizes.length !== node.children.length) throw new LayoutError(`expected ${node.children.length} sizes, got ${sizes.length}`);
  node.sizes = clampSizes(sizes);
  return checked(withRoot(layout, root));
}

/** Normalises to 1 with every entry ≥ MIN_SIZE (when n·MIN_SIZE ≤ 1). */
export function clampSizes(sizes                   )           {
  const n = sizes.length;
  const raw = sizes.map((s) => (Number.isFinite(s) && s > 0 ? s : 0));
  const total = raw.reduce((a, b) => a + b, 0);
  let out = total > 0 ? raw.map((s) => s / total) : raw.map(() => 1 / n);
  const fixed = new Set        ();
  for (let pass = 0; pass < n; pass++) {
    const low = out.map((s, i) => (s < MIN_SIZE && !fixed.has(i) ? i : -1)).filter((i) => i >= 0);
    if (low.length === 0) break;
    for (const i of low) fixed.add(i);
    const freeTotal = out.reduce((a, s, i) => (fixed.has(i) ? a : a + s), 0);
    const share = 1 - fixed.size * MIN_SIZE;
    out = out.map((s, i) => (fixed.has(i) ? MIN_SIZE : freeTotal > 0 ? (s / freeTotal) * share : share / (n - fixed.size)));
  }
  return out;
}

export function setActive(layout        , paneId        )         {
  requirePane(layout, paneId);
  return withRoot(layout, cloneNode(layout.root), paneId);
}

export function setGroup(layout        , paneId        , group           )         {
  requirePane(layout, paneId);
  if (!GROUPS.includes(group)) throw new LayoutError(`invalid group "${String(group)}"`);
  const [root] = mapPane(layout.root, paneId, (p) => ({ ...p, group }));
  return withRoot(layout, root );
}

/** Sets (or, with undefined, clears) a pane's explicit density. */
export function setDensity(layout        , paneId        , density                     )         {
  requirePane(layout, paneId);
  if (density !== undefined && !DENSITY_LIST.includes(density)) throw new LayoutError(`invalid density "${String(density)}"`);
  const [root] = mapPane(layout.root, paneId, (p) => {
    const next = clonePane(p);
    if (density === undefined) delete next.density;
    else next.density = density;
    return next;
  });
  return withRoot(layout, root );
}

// ── Validation and (de)serialisation ─────────────────────────────────────────

const isObj = (x         )                               => typeof x === 'object' && x !== null && !Array.isArray(x);

/** Every problem with `layout`; [] when valid. */
export function validateLayout(layout         )           {
  const errors           = [];
  if (!isObj(layout)) return ['layout is not an object'];
  if (layout.v !== 2) errors.push(`v must be 2 (got ${JSON.stringify(layout.v)})`);
  if (typeof layout.id !== 'string' || layout.id === '') errors.push('id must be a non-empty string');
  if (typeof layout.name !== 'string') errors.push('name must be a string');
  const ids           = [];
  let maxDepth = 0;

  const visit = (n         , depth        , where        )       => {
    if (!isObj(n)) {
      errors.push(`${where}: node is not an object`);
      return;
    }
    if (n.type === 'pane') {
      if (typeof n.id !== 'string' || n.id === '') errors.push(`${where}: empty pane id`);
      else ids.push(n.id);
      if (!(PANE_KINDS                      ).includes(n.kind)) errors.push(`${where}: unknown kind ${JSON.stringify(n.kind)}`);
      if (!GROUPS.includes(n.group)) errors.push(`${where}: group must be A–D or null (got ${JSON.stringify(n.group)})`);
      if (n.density !== undefined && !DENSITY_LIST.includes(n.density          )) errors.push(`${where}: density must be dense, chart or review`);
      if (!isObj(n.props)) errors.push(`${where}: props must be an object`);
      return;
    }
    if (n.type !== 'split') {
      errors.push(`${where}: type must be pane or split`);
      return;
    }
    maxDepth = Math.max(maxDepth, depth);
    if (n.dir !== 'row' && n.dir !== 'col') errors.push(`${where}: dir must be row or col`);
    const kids = Array.isArray(n.children) ? n.children : [];
    const sizes = Array.isArray(n.sizes) ? n.sizes : [];
    if (kids.length < 2) errors.push(`${where}: a split needs at least 2 children`);
    if (sizes.length !== kids.length) errors.push(`${where}: ${sizes.length} sizes for ${kids.length} children`);
    if (sizes.some((s) => typeof s !== 'number' || !Number.isFinite(s))) errors.push(`${where}: sizes must be numbers`);
    else {
      const sum = (sizes            ).reduce((a, b) => a + b, 0);
      if (Math.abs(sum - 1) > 1e-6) errors.push(`${where}: sizes sum to ${sum}, not 1`);
      if ((sizes            ).some((s) => s < MIN_SIZE - 1e-9)) errors.push(`${where}: a size is below ${MIN_SIZE}`);
    }
    kids.forEach((c, i) => visit(c, depth + 1, `${where}.${i}`));
  };
  visit(layout.root, 1, 'root');

  if (maxDepth > MAX_DEPTH) errors.push(`splits nest ${maxDepth} deep (max ${MAX_DEPTH})`);
  if (ids.length > MAX_PANES) errors.push(`${ids.length} panes (max ${MAX_PANES})`);
  const dup = ids.filter((id, i) => ids.indexOf(id) !== i);
  if (dup.length) errors.push(`duplicate pane ids: ${[...new Set(dup)].join(', ')}`);
  if (typeof layout.active !== 'string' || !ids.includes(layout.active)) errors.push(`active ${JSON.stringify(layout.active)} is not a pane id`);
  return errors;
}

export function serializeLayout(layout        )         {
  return JSON.stringify(layout);
}

// ── Vault persistence (`layout:<id>` + `layout:last`) ───────────────────────

/** Writes `layout` under `layout:<id>` (default its own id) and records it as `layout:last`. */
export async function saveLayoutTo(vault           , layout        , nowMs        , id         = layout.id)                {
  const saved         = { ...layout, id };
  const errors = validateLayout(saved);
  if (errors.length) throw new LayoutError(errors.join('; '));
  const enc = new TextEncoder();
  const meta = { rows: panes(saved).length, syncedUtc: nowMs, sourceHash: `layout:${id}` };
  await vault.put(layoutKey(id), enc.encode(serializeLayout(saved)), meta);
  await vault.put(LAST_LAYOUT_KEY, enc.encode(id), { ...meta, rows: 0 });
}

/** Reads and validates `layout:<id>`; throws LayoutError when it is missing or invalid. */
export async function loadLayoutFrom(vault           , id        )                  {
  const entry = await vault.get(layoutKey(id));
  if (!entry) throw new LayoutError(`no saved layout "${id}"`);
  return parseLayout(new TextDecoder().decode(entry.bytes));
}

/** The id stored under `layout:last`, or null. */
export async function lastLayoutId(vault           )                         {
  const entry = await vault.get(LAST_LAYOUT_KEY);
  return entry ? new TextDecoder().decode(entry.bytes) : null;
}

/** Parses and validates; throws LayoutError on bad JSON or any validation error. */
export function parseLayout(json        )         {
  let data         ;
  try {
    data = JSON.parse(json);
  } catch (err) {
    throw new LayoutError(`bad layout JSON: ${(err         ).message}`);
  }
  const errors = validateLayout(data);
  if (errors.length) throw new LayoutError(errors.join('; '));
  return data          ;
}
