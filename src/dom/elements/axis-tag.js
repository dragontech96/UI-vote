/**
 * <tc-axis-tag>: a pill on the right price axis (DESIGN §7.1).
 *   variant="last"  last price on --surface-4 (never green/red); inside a tc-pane[data-live="true"]
 *                   the bar-close countdown stacks beneath it.
 *   variant="key"   a key price level in --accent-yellow with a 2px left tick.
 * Neutral by design: no directional colour on axis elements.
 *
 *   tag.set('5,912.25', '55:54');   // countdown string or null
 *   tag.y = 120;                     // CSS px from the top of the pane body (centre of the price)
 */
import { define, h, setAttr, setText } from '../define.js';

export class TcAxisTag extends HTMLElement {
  #price                     = null;
  #countdown                     = null;
  #y = 0;

  connectedCallback()       {
    if (this.#price) return;
    if (!this.hasAttribute('variant')) this.setAttribute('variant', 'last');
    this.#price = h('span', { class: 'tc-axis-tag__price num mono' });
    this.#countdown = h('span', { class: 'tc-axis-tag__countdown num mono' });
    this.append(this.#price, this.#countdown);
  }

  set(price        , countdown                = null)       {
    if (!this.#price || !this.#countdown) return;
    setText(this.#price, price);
    setText(this.#countdown, countdown ?? '');
    setAttr(this, 'data-countdown', countdown === null ? null : '');
  }

  get y()         {
    return this.#y;
  }

  /** Vertical centre in px. Positioned with transform: a live-data move, so no transition. */
  set y(px        ) {
    this.#y = px;
    this.style.transform = `translateY(${Math.round(px)}px)`; // CSS margin centres the price row on px
  }
}

define('tc-axis-tag', TcAxisTag);
