/**
 * The single source of truth for every design token (DESIGN.md v2 §4–6).
 * This file and the generated src/styles/tokens.css are the only places a colour literal may appear.
 * Edit here, then run `node scripts/gen-tokens.ts`; never hand-edit tokens.css and never retint a §4 value.
 */

/** Per-container density (DESIGN §6): the nearest `[data-density]` ancestor wins. */
                                                   
/** Link group of a pane (DESIGN §7.2); null = unlinked. */
                                                     
export const LINK_GROUPS = ['A', 'B', 'C', 'D']         ;
                                                

/** Recursively freezes a constant so painters and workers cannot mutate shared tokens. */
function deepFreeze   (value   )    {
  if (value && typeof value === 'object') {
    for (const v of Object.values(value)) deepFreeze(v);
    Object.freeze(value);
  }
  return value;
}

export const TOKENS = deepFreeze({
  /** Elevation ladder: index 0 is the chart canvas, 5 is tooltips, menus and the command palette. */
  surface: ['#121316', '#16171A', '#1C1C1E', '#232428', '#2C2C2E', '#343538'],
  /** Canvas grid lines (≈1.14:1 on surface-0, deliberately faint). */
  chart: { grid: '#1E2025' },
  /** `active` is the 1px outline of the single active pane (= accent cyan). */
  border: { hairline: '#2E2F33', strong: '#3A3B40', input: '#898A90', active: '#5AC8FA' },
  /** Softened text: no #FFF, primary ≤ 13.1:1 on the canvas. Tertiary only on surfaces 0–3. */
  text: { primary: '#D6D8DE', secondary: '#A1A1A6', tertiary: '#898A90', disabled: '#57585E' },
  accent: {
    yellow: '#F0C84A',
    yellowTint: 'rgba(240, 200, 74, 0.14)',
    cyan: '#5AC8FA',
    cyanTint: 'rgba(90, 200, 250, 0.14)',
    /** Crosshair stroke. */
    cyanLine: 'rgba(90, 200, 250, 0.45)',
  },
  /** Candles, signed deltas and breadth tints only. Status dots use the status aliases. */
  dir: { up: '#5AA876', upTint: 'rgba(90, 168, 118, 0.16)', down: '#D0666A', downTint: 'rgba(208, 102, 106, 0.16)' },
  heat: ['#1C1E22', '#1F2830', '#223542', '#264357', '#2B546E', '#326686'],
  series: { 1: '#56B4E9', 2: '#E07B39', 3: '#2BB38A', 4: '#CC79A7', 5: '#4A8FD9', 6: '#B3B3BC' },
  font: {
    sans: '-apple-system, BlinkMacSystemFont, "SF Pro Text", "Inter", "Segoe UI", system-ui, sans-serif',
    mono: '"SF Mono", "JetBrains Mono", ui-monospace, Menlo, Consolas, monospace',
  },
  /** Nothing above 6px. */
  radius: { none: '0px', xs: '2px', sm: '4px', md: '6px' },
  /** Density-constant type sizes in px (DESIGN §5). */
  type: { heroPrice: 24, hud: 12, axis: 11, unit: 10 },
  /** Shell chrome is density-independent (DESIGN §6). */
  shell: { topbarH: 36, railW: 44, drawerW: 320, statusH: 24 },
  size: { priceAxisMinW: 64, hairline: 1, hairlineRetina: 0.5 },
  motion: { chromeMs: 140, ease: 'cubic-bezier(0.2, 0, 0, 1)' },
}         );

/**
 * Framework aliases: each points at an existing token, so no new colour enters the system.
 * Status dots use the status aliases so `--dir-*` stays reserved for candles and deltas; link
 * badges reuse the deuteranopia-audited series 1–4 and always carry their letter.
 */
export const ALIASES = deepFreeze({
  'status-ok': 'dir-up',
  'status-warn': 'accent-yellow',
  'status-bad': 'dir-down',
  'text-axis-color': 'text-tertiary',
  'link-a': 'series-1',
  'link-b': 'series-2',
  'link-c': 'series-3',
  'link-d': 'series-4',
}         );

                                
                     
               
                
                  
              
                   
                      
                   
                                              
                 
                      
                      
                   
                                                 
                  
 

export const DENSITIES                                                     = deepFreeze({
  dense: { rowH: 26, chipH: 22, paneGap: 1, pad: 4, cellPadX: 6, paneHeaderH: 24, textBase: 12, lhBase: 1.3, textTitleLg: 15, textTitleSm: 12, textMeta: 11, measure: 'none' },
  chart: { rowH: 32, chipH: 26, paneGap: 4, pad: 8, cellPadX: 8, paneHeaderH: 28, textBase: 13, lhBase: 1.4, textTitleLg: 18, textTitleSm: 13, textMeta: 12, measure: 'none' },
  review: { rowH: 40, chipH: 30, paneGap: 12, pad: 16, cellPadX: 12, paneHeaderH: 32, textBase: 14, lhBase: 1.55, textTitleLg: 20, textTitleSm: 15, textMeta: 12, measure: '68ch' },
});

/** The density used when no ancestor carries data-density (also emitted on :root). */
export const DEFAULT_DENSITY          = 'dense';

                              
                                
                
                            
                                                       
                          
 

/**
 * Redundant non-colour encoding for the series palette. s1/s5 and s4/s6 collide under
 * deuteranopia, so each of those pairs differs in width, node or dash (s6 always dashed).
 */
export const SERIES_STYLES                                                       = deepFreeze({
  1: { width: 2, node: 'filled', dash: [] },
  2: { width: 1.5, node: 'filled', dash: [] },
  3: { width: 1.5, node: 'filled', dash: [] },
  4: { width: 1.5, node: 'filled', dash: [] },
  5: { width: 1, node: 'hollow', dash: [] },
  6: { width: 1, node: 'hollow', dash: [4, 3] },
});
