/**
 * Mirrors FocusRegistry holders onto `[data-active-pane]` and `[data-armed]` (DESIGN §4
 * single-holder cues). CSS paints the 1px --border-active outline and the yellow armed outline
 * only through those attributes, so the registry is the single authority: at most one active
 * pane and one armed control per page. Never set either attribute by hand.
 *
 * In dev or audit mode, watchFocus() adds a MutationObserver that reports any moment with more
 * than one holder of either kind (someone set the attribute by hand).
 */
import { FocusRegistry,                } from '../core/focus-registry.js';

/** The page's focus registry. Panes claim 'pane'; an armed level or alert trigger claims 'armed'. */
export const focus = new FocusRegistry();

                                                    

const ATTR                            = { pane: 'data-active-pane', armed: 'data-armed' };

let mirrored                      = null;

/**
 * Starts mirroring `registry` onto element ids (owner = element id). Idempotent for the shared
 * registry; returns the stop function.
 */
export function mirrorFocus(registry                = focus, resolve                                    = (id) => document.getElementById(id))             {
  if (registry === focus && mirrored) return mirrored;
  const last                                   = { pane: null, armed: null };
  const apply = (h                                               ) => {
    for (const kind of ['pane', 'armed']         ) {
      if (last[kind] === h[kind]) continue;
      if (last[kind]) resolve(last[kind] )?.removeAttribute(ATTR[kind]);
      if (h[kind]) resolve(h[kind] )?.setAttribute(ATTR[kind], '');
      last[kind] = h[kind];
    }
  };
  apply(registry.holders());
  const off = registry.onChange(apply);
  const stop = () => {
    off();
    if (registry === focus) mirrored = null;
  };
  if (registry === focus) mirrored = stop;
  return stop;
}

export function countFocus(root             = document)              {
  return {
    pane: root.querySelectorAll('[data-active-pane]').length,
    armed: root.querySelectorAll('[data-armed]').length,
  };
}

/** Dev/audit guard: calls report(counts) whenever either kind exceeds one holder. */
export function watchFocus(report                               , root          = document.documentElement)             {
  const check = () => {
    const c = countFocus(root);
    if (c.pane > 1 || c.armed > 1) report(c);
  };
  const mo = new MutationObserver(check);
  mo.observe(root, { subtree: true, attributes: true, attributeFilter: ['data-active-pane', 'data-armed'], childList: true });
  check();
  return () => mo.disconnect();
}
