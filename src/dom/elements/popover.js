/**
 * <tc-popover>: a small non-blocking popover (provenance, job list, layout/sync). No backdrop,
 * no focus trap, never fixed full-screen. Place it inside a positioned wrapper next to its anchor;
 * it opens below (default) or above (`placement="above"`). Escape or a click outside closes it.
 *
 *   <span class="tc-anchor"><button>…</button><tc-popover>…</tc-popover></span>
 *   popover.toggle();
 *
 * Events: `tc-popover-toggle` {detail: {open}}.
 */
import { define } from '../define.js';

export class TcPopover extends HTMLElement {
  #onDocDown = (e       ) => {
    const anchor = this.parentElement;
    if (anchor && e.target instanceof Node && anchor.contains(e.target)) return;
    this.close();
  };

  #onKey = (e               ) => {
    if (e.key === 'Escape') this.close();
  };

  connectedCallback()       {
    if (!this.hasAttribute('role')) this.setAttribute('role', 'dialog');
    this.setAttribute('aria-modal', 'false');
    if (!this.hasAttribute('data-open')) this.setAttribute('data-open', 'false');
  }

  disconnectedCallback()       {
    this.#unlisten();
  }

  get isOpen()          {
    return this.getAttribute('data-open') === 'true';
  }

  open()       {
    if (this.isOpen) return;
    this.setAttribute('data-open', 'true');
    document.addEventListener('pointerdown', this.#onDocDown, true);
    document.addEventListener('keydown', this.#onKey);
    this.#announce();
  }

  close()       {
    if (!this.isOpen) return;
    this.setAttribute('data-open', 'false');
    this.#unlisten();
    this.#announce();
  }

  toggle()       {
    if (this.isOpen) this.close();
    else this.open();
  }

  #unlisten()       {
    document.removeEventListener('pointerdown', this.#onDocDown, true);
    document.removeEventListener('keydown', this.#onKey);
  }

  #announce()       {
    this.dispatchEvent(new CustomEvent('tc-popover-toggle', { bubbles: true, detail: { open: this.isOpen } }));
  }
}

define('tc-popover', TcPopover);
