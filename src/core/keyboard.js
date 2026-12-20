/**
 * Keyboard-first grammar (DESIGN §8.2) as a pure reducer. dom/keyboard-adapter.ts turns a
 * KeyboardEvent into KeyInput, applies the effects, and calls preventDefault when told to.
 * Chords match on `code`, because macOS Option rewrites `key` (Option+1 → '¡', Option+H → '˙').
 *
 * One overlay, one reducer: the command palette. Its query buffer lives here, so typing never
 * needs a focused text input; <tc-command-palette> renders whatever the effects say.
 */
                                                     
                                                 

                           
                                                                                             
               
                                                                                              
              
               
                
                
                 
                                                                     
                        
                                                     
                     
                                                                                                                                
                             
 

                          
                                                                         
 

                      
                                                                
                                                                                 
                            
                                                                                                
                                           
                          
                            
                                    
                          
                            
                           
                          
                            
                             
                                           

                           
                 
                      
                          
 

export const KB_INITIAL          = Object.freeze({ palette: null });

const ALT_GROUPS                            = { Digit1: 'A', Digit2: 'B', Digit3: 'C', Digit4: 'D', Digit0: null };
const ALT_SIMPLE                           = {
  KeyL: { type: 'cycleGroup' },
  KeyD: { type: 'cycleDensity' },
  KeyH: { type: 'dropKeyLevel' },
  KeyA: { type: 'createAlert' },
};
const TAB_NEXT                                     = { all: 'ticker', ticker: 'view', view: 'layout', layout: 'command', command: 'all', interval: 'all' };

const pass = (state         )           => ({ state, effects: [], preventDefault: false });
const handled = (state         , ...effects            )           => ({ state, effects, preventDefault: true });

function open(scope              , buffer        )           {
  return handled({ palette: { scope, buffer, index: 0 } }, { type: 'openPalette', scope, buffer });
}

function update(scope              , buffer        , index        )           {
  return handled({ palette: { scope, buffer, index } }, { type: 'updatePalette', scope, buffer, index });
}

const CLOSED          = Object.freeze({ palette: null });

/** Keys while the palette is open (after the global chords). */
function paletteKey(state         , k          )           {
  const { scope, buffer, index } = state.palette ;
  switch (k.code) {
    case 'ArrowDown':
      return update(scope, buffer, index + 1);
    case 'ArrowUp':
      return update(scope, buffer, Math.max(0, index - 1));
    case 'Tab':
      return update(TAB_NEXT[scope], buffer, 0);
    case 'Enter':
    case 'NumpadEnter':
      return handled(CLOSED, { type: 'runPalette', scope, buffer, index, newPane: k.shift }, { type: 'closePalette' });
    case 'Backspace':
      if (buffer === '') return handled(CLOSED, { type: 'closePalette' });
      return update(scope, buffer.slice(0, -1), 0);
  }
  if (k.key.length === 1) return update(scope, buffer + k.key, 0);
  return pass(state);
}

/**
 * Precedence: composing → ⌘/Ctrl+K (even in an input) → ⌘/Ctrl+1..9 → ⌘/Ctrl+Shift+S → other
 * ⌘/Ctrl → focused input → Alt chords → Escape → open palette → / [ ] → Space/Enter on a pane →
 * A–Z (ticker scope) → 1–9 (interval scope).
 */
export function kbReduce(state         , k          )           {
  if (k.composing) return pass(state);
  if (k.meta || k.ctrl) {
    if (k.code === 'KeyK') return open('all', '');
    const digit = /^Digit([1-9])$/.exec(k.code);
    if (digit) return k.inputFocused ? pass(state) : handled(state, { type: 'focusPane', n: Number(digit[1]) });
    if (k.shift && k.code === 'KeyS') return handled(state, { type: 'saveLayout' });
    return pass(state);
  }
  if (k.inputFocused) return pass(state);

  if (k.alt) {
    if (k.code in ALT_GROUPS) return handled(state, { type: 'joinGroup', group: ALT_GROUPS[k.code]  });
    const fx = ALT_SIMPLE[k.code];
    return fx ? handled(state, { ...fx }) : pass(state);
  }

  if (k.code === 'Escape') return state.palette ? handled(CLOSED, { type: 'closePalette' }) : pass(state);
  if (state.palette) return paletteKey(state, k);

  if (!k.shift) {
    if (k.code === 'Slash') return open('all', '');
    if (k.code === 'BracketLeft') return handled(state, { type: 'toggleRail' });
    if (k.code === 'BracketRight') return handled(state, { type: 'toggleDrawer' });
  }
  if (k.focusedPane !== null) {
    if (k.code === 'Space') return handled(state, { type: 'crosshairLock' });
    if (k.code === 'Enter' || k.code === 'NumpadEnter') return handled(state, { type: 'activatePane', pane: k.focusedPane });
  }

  const letter = /^Key([A-Z])$/.exec(k.code);
  if (letter) return open('ticker', /^[a-z]$/i.test(k.key) ? k.key.toUpperCase() : letter[1] );
  const digit = /^(?:Digit|Numpad)([1-9])$/.exec(k.code);
  if (digit && !k.shift) return open('interval', digit[1] );

  return pass(state);
}
