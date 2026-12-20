/**
 * <tc-ds-badge>: the pane's bottom-right downsampling badge, beside the time axis (DESIGN §2.3).
 * Feed it the result of core dsBadge(planRender(...), ctx); UI code never calls lttb directly.
 *
 *   badge.badge = dsBadge(plan, { live: pane.dataset.live === 'true', keyLevels, visible });
 *
 * Hidden at 1:1. --text-tertiary at rest; data-escalate (data-live pane, a compressed bar spans a
 * visible key level) switches it to --accent-yellow. The tooltip shows raw → rendered counts.
 */
                                                 
import { define, setAttr, setText } from '../define.js';

export class TcDsBadge extends HTMLElement {
  #badge        = { text: null, escalate: false, tooltip: null };

  connectedCallback()       {
    this.classList.add('num', 'mono');
    this.#render();
  }

  get badge()        {
    return this.#badge;
  }

  set badge(b       ) {
    this.#badge = b;
    this.#render();
  }

  #render()       {
    const b = this.#badge;
    this.hidden = b.text === null;
    setText(this, b.text ?? '');
    setAttr(this, 'title', b.tooltip);
    setAttr(this, 'aria-label', b.text && b.tooltip ? `${b.text}: ${b.tooltip}` : null);
    setAttr(this, 'data-escalate', b.escalate ? '' : null);
  }
}

define('tc-ds-badge', TcDsBadge);
