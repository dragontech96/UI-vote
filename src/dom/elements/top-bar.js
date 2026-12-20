/**
 * <tc-top-bar>: the top utility bar (--topbar-h: 36/40/44px). A horizontal toolbar; place, in
 * order, the symbol selector, <tc-freshness> right beside it (DESIGN §2.2), the timeframe strip,
 * layout and link controls. A `.tc-top-bar__spacer` child pushes the rest right.
 *
 *   <tc-top-bar data-area="topbar">
 *     <span class="tc-top-bar__symbol mono">ES1!</span><tc-freshness></tc-freshness>
 *     <span class="tc-top-bar__spacer"></span> …chips…
 *   </tc-top-bar>
 */
import { define } from '../define.js';

export class TcTopBar extends HTMLElement {
  connectedCallback()       {
    if (!this.hasAttribute('role')) this.setAttribute('role', 'toolbar');
    if (!this.hasAttribute('aria-label')) this.setAttribute('aria-label', 'Workspace');
  }
}

define('tc-top-bar', TcTopBar);
