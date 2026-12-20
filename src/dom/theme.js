/**
 * Density and token access for script code (DESIGN §6).
 *
 * Density is per container: `data-density="dense|chart|review"` on <html>, tc-shell, tc-pane,
 * tc-table or any element; the nearest ancestor wins and CSS custom properties cascade from it
 * (never fork component trees). setDensity() changes it and announces `tc-density-change` on the
 * document so painters and tables re-measure.
 *
 * cssVar() and palette() read computed token values once per element and cache them until the
 * next density change; painters call palette() per draw, which is a cache hit, never a style recalc.
 */
import { DEFAULT_DENSITY,                                } from '../tokens/tokens.js';
import { isDensity } from '../core/density.js';

                                      
              
                          
 

export const DENSITY_CHANGE = 'tc-density-change';

let varCache = new WeakMap                              ();
let paletteCache = new WeakMap                  ();

const rootEl = ()          => document.documentElement;

/** Sets (or, with null, removes) `data-density` on el, invalidates token caches and notifies listeners. */
export function setDensity(el         , d                )       {
  if (d !== null && !isDensity(d)) throw new RangeError(`unknown density "${String(d)}"`);
  if (d === null) el.removeAttribute('data-density');
  else el.setAttribute('data-density', d);
  invalidateTokens();
  document.dispatchEvent(new CustomEvent                     (DENSITY_CHANGE, { detail: { el, density: d } }));
}

/** The effective density at el: its closest [data-density] ancestor (or itself), else DEFAULT_DENSITY. */
export function densityOf(el         )          {
  const host = el.closest?.('[data-density]');
  const d = host?.getAttribute('data-density');
  return isDensity(d) ? d : DEFAULT_DENSITY;
}

/** Calls cb after every setDensity(). Returns the unsubscribe function. */
export function onDensityChange(cb                                       )             {
  const fn = (e       ) => cb((e                                    ).detail);
  document.addEventListener(DENSITY_CHANGE, fn);
  return () => document.removeEventListener(DENSITY_CHANGE, fn);
}

/** Drops every cached token value (call after changing data-density by hand). */
export function invalidateTokens()       {
  varCache = new WeakMap();
  paletteCache = new WeakMap();
}

/** Computed value of a custom property on el (default <html>), cached until the next density change. */
export function cssVar(name        , el          = rootEl())         {
  let m = varCache.get(el);
  if (!m) varCache.set(el, (m = new Map()));
  let v = m.get(name);
  if (v === undefined) {
    v = getComputedStyle(el).getPropertyValue(name).trim();
    m.set(name, v);
  }
  return v;
}

/** A px-valued token as a number (`--row-h` → 26). NaN when unset. */
export function cssPx(name        , el          )         {
  return Number.parseFloat(cssVar(name, el));
}

/** Resolved colours and type for Canvas2D painters. Strings are whatever the token holds. */
                          
                 
                                          
               
                   
                                              
                   
                   
                   
                 
                       
                      
                      
                        
                                                                       
               
             
               
                 
                   
                 
                     
               
                   
                                                
                                                                               
                                                                 
                          
                   
                   
                 
                
 

export function palette(el          = rootEl())          {
  const hit = paletteCache.get(el);
  if (hit) return hit;
  const v = (name        ) => cssVar(name, el);
  const p          = Object.freeze({
    canvas: v('--surface-0'),
    grid: v('--chart-grid'),
    surface2: v('--surface-2'),
    surface4: v('--surface-4'),
    surface5: v('--surface-5'),
    hairline: v('--border-hairline'),
    strong: v('--border-strong'),
    borderActive: v('--border-active'),
    borderInput: v('--border-input'),
    textPrimary: v('--text-primary'),
    textSecondary: v('--text-secondary'),
    axis: v('--text-axis-color'),
    up: v('--dir-up'),
    down: v('--dir-down'),
    upTint: v('--dir-up-tint'),
    downTint: v('--dir-down-tint'),
    yellow: v('--accent-yellow'),
    yellowTint: v('--accent-yellow-tint'),
    cyan: v('--accent-cyan'),
    cyanLine: v('--accent-cyan-line'),
    series: Object.freeze({ 1: v('--series-1'), 2: v('--series-2'), 3: v('--series-3'), 4: v('--series-4'), 5: v('--series-5'), 6: v('--series-6') }),
    link: Object.freeze({ A: v('--link-a'), B: v('--link-b'), C: v('--link-c'), D: v('--link-d') }),
    heat: Object.freeze([0, 1, 2, 3, 4, 5].map((i) => v(`--heat-${i}`))),
    fontMono: v('--font-mono'),
    fontSans: v('--font-sans'),
    axisPx: cssPx('--text-axis', el),
    hudPx: cssPx('--text-hud', el),
  });
  paletteCache.set(el, p);
  return p;
}
