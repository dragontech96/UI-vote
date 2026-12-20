/**
 * Single-holder cues (DESIGN §4): at most one active pane (1px --border-active outline) and at
 * most one armed control (1px --accent-yellow outline + tint). Claiming a kind releases its
 * previous holder. dom/focus-dom.ts mirrors the holders onto `[data-active-pane]` and
 * `[data-armed]`; CSS paints the cues only through those attributes.
 */

                                         

                               
                      
                       
 

export class FocusRegistry {
  #holders               = { pane: null, armed: null };
  #listeners = new Set                           ();

  /** Gives `kind` to `owner`. Returns the previous holder (null if none or if `owner` already held it). */
  claim(kind           , owner        )                {
    const from = this.#holders[kind];
    if (from === owner) return null;
    this.#set(kind, owner);
    return from;
  }

  /** Frees `kind` if `owner` holds it. Returns false when `owner` did not hold it. */
  release(kind           , owner        )          {
    if (this.#holders[kind] !== owner) return false;
    this.#set(kind, null);
    return true;
  }

  holders()               {
    return { ...this.#holders };
  }

  /** Called once per change with a copy of the new holders. Returns the unsubscribe function. */
  onChange(cb                           )             {
    this.#listeners.add(cb);
    return () => void this.#listeners.delete(cb);
  }

  #set(kind           , to               )       {
    this.#holders = { ...this.#holders, [kind]: to };
    for (const cb of [...this.#listeners]) cb(this.holders());
  }
}
