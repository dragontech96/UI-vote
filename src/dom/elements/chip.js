/**
 * <tc-chip>: filter pill, preset tab or column-set tab (--chip-h: 22/26/30px by density, 4px radius).
 * Rest: neutral hairline. Selected: --accent-cyan-tint fill with --accent-cyan border and text.
 * Keyboard: Tab to focus (cyan ring), Enter or Space to press.
 *
 *   <tc-chip toggle>Rel Vol</tc-chip>        self-toggles `selected`, fires `change`
 *   <tc-chip selected>Overview</tc-chip>     owner manages `selected` (radio-like groups)
 *
 * Attributes: selected, toggle, disabled. Events: click, change (toggle chips only).
 */
import { define } from '../define.js';

export class TcChip extends HTMLElement {
  static observedAttributes = ['selected', 'disabled'];

  connectedCallback()       {
    if (!this.hasAttribute('role')) this.setAttribute('role', 'button');
    if (!this.hasAttribute('tabindex')) this.tabIndex = this.disabled ? -1 : 0;
    this.#sync();
    this.addEventListener('click', this.#onClick);
    this.addEventListener('keydown', this.#onKey);
  }

  disconnectedCallback()       {
    this.removeEventListener('click', this.#onClick);
    this.removeEventListener('keydown', this.#onKey);
  }

  attributeChangedCallback()       {
    this.#sync();
  }

  get selected()          {
    return this.hasAttribute('selected');
  }

  set selected(on         ) {
    this.toggleAttribute('selected', on);
  }

  get disabled()          {
    return this.hasAttribute('disabled');
  }

  #sync()       {
    const role = this.getAttribute('role');
    const state = role === 'tab' ? 'aria-selected' : 'aria-pressed';
    this.setAttribute(state, String(this.selected));
    this.setAttribute('aria-disabled', String(this.disabled));
  }

  #onClick = (e       )       => {
    if (this.disabled) {
      e.stopImmediatePropagation();
      return;
    }
    if (this.hasAttribute('toggle')) {
      this.selected = !this.selected;
      this.dispatchEvent(new Event('change', { bubbles: true }));
    }
  };

  #onKey = (e               )       => {
    if (e.target !== this || (e.key !== 'Enter' && e.key !== ' ')) return;
    e.preventDefault();
    this.click();
  };
}

define('tc-chip', TcChip);
