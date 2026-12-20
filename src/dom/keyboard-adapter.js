/**
 * Turns keydown events into core/keyboard.ts KeyInput, runs kbReduce, applies the effects and
 * calls preventDefault only when the reducer says so.
 *
 * focusedPane: the pane's id when a <tc-pane> itself has focus; the active pane when focus is on
 * the body; null on any other control, so buttons, chips and table scrollers keep native keys.
 *
 * Built-in effects (applied before the event goes out):
 *   activatePane, focusPane n → the pane's activate() (nth tc-pane in document order for focusPane)
 *   joinGroup, cycleGroup     → the active pane's `group` / cycleGroup()
 *   cycleDensity              → setDensity(active pane, next of dense → chart → review)
 *   toggleRail, toggleDrawer  → the page's <tc-shell>
 * Every effect is then dispatched as a `tc-kb` CustomEvent on the document ({detail: KbEffect});
 * <tc-command-palette> renders the palette ones, the page handles the rest (saveLayout,
 * dropKeyLevel, createAlert, crosshairLock). A palette opened or closed by mouse announces
 * `tc-palette-state` ({detail: KbState['palette']}) and the reducer state follows it.
 */
import { kbReduce, KB_INITIAL,                                            } from '../core/keyboard.js';
                                                              
import { focus } from './focus-dom.js';
import { densityOf, setDensity } from './theme.js';

                                     
export const PALETTE_STATE_EVENT = 'tc-palette-state';

                                        
                    
                      
                    
 

const NEXT_DENSITY                           = { dense: 'chart', chart: 'review', review: 'dense' };

function isTextInput(el                )          {
  if (!el) return false;
  if (el instanceof HTMLElement && el.isContentEditable) return true;
  const tag = el.tagName;
  if (tag === 'TEXTAREA' || tag === 'SELECT') return true;
  if (tag !== 'INPUT') return false;
  const type = (el                    ).type;
  return !['button', 'checkbox', 'radio', 'range', 'reset', 'submit', 'color', 'file', 'image'].includes(type);
}

export function focusedPaneOf(doc          )                {
  const el = doc.activeElement;
  if (!el || el === doc.body || el === doc.documentElement) return focus.holders().pane;
  return el.tagName === 'TC-PANE' ? el.id || null : null;
}

export function toKeyInput(e               , doc           = document)           {
  return {
    code: e.code,
    key: e.key,
    alt: e.altKey,
    meta: e.metaKey,
    ctrl: e.ctrlKey,
    shift: e.shiftKey,
    inputFocused: isTextInput(doc.activeElement),
    composing: e.isComposing || e.keyCode === 229,
    focusedPane: focusedPaneOf(doc),
  };
}

                                  
                                                                                      
                                        
 

/** Installs the global keyboard grammar on a document. Returns uninstall. */
export function installKeyboard(doc           = document, { onEffect }                  = {})             {
  let state          = KB_INITIAL;
  const activePane = ()                  => {
    const id = focus.holders().pane;
    return id ? (doc.getElementById(id)                   ) : null;
  };

  const builtIn = (fx          ) => {
    switch (fx.type) {
      case 'activatePane': {
        const el = doc.getElementById(fx.pane)                   ;
        if (el?.activate) el.activate();
        else focus.claim('pane', fx.pane);
        break;
      }
      case 'focusPane': {
        const el = doc.querySelectorAll          ('tc-pane')[fx.n - 1];
        el?.focus();
        el?.activate?.();
        break;
      }
      case 'joinGroup': {
        const el = activePane();
        if (el && 'group' in el) el.group = fx.group;
        break;
      }
      case 'cycleGroup':
        activePane()?.cycleGroup?.();
        break;
      case 'cycleDensity': {
        const el = activePane();
        if (el) setDensity(el, NEXT_DENSITY[densityOf(el)]);
        break;
      }
      case 'toggleRail':
        (doc.querySelector('tc-shell')                                      )?.toggleRail?.();
        break;
      case 'toggleDrawer':
        (doc.querySelector('tc-shell')                                        )?.toggleDrawer?.();
        break;
    }
  };

  const onKeyDown = (e               ) => {
    const res = kbReduce(state, toKeyInput(e, doc));
    state = res.state;
    if (res.preventDefault) e.preventDefault();
    for (const fx of res.effects) {
      builtIn(fx);
      doc.dispatchEvent(new CustomEvent               ('tc-kb', { detail: fx }));
      onEffect?.(fx);
    }
  };

  const onPaletteState = (e       ) => {
    const p = (e                                   ).detail;
    state = { palette: p ? { scope: p.scope, buffer: p.buffer, index: p.index } : null };
  };

  doc.addEventListener('keydown', onKeyDown);
  doc.addEventListener(PALETTE_STATE_EVENT, onPaletteState);
  return () => {
    doc.removeEventListener('keydown', onKeyDown);
    doc.removeEventListener(PALETTE_STATE_EVENT, onPaletteState);
  };
}
