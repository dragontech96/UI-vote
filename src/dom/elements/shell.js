/**
 * <tc-shell>: the workspace frame. A CSS grid with five areas; children opt in with data-area:
 *
 *   <tc-shell data-rail="open" data-drawer="open">
 *     <tc-top-bar data-area="topbar">…</tc-top-bar>
 *     <nav data-area="rail">…</nav>
 *     <main data-area="main">…</main>
 *     <aside data-area="drawer">…</aside>
 *     <tc-status-strip data-area="status"></tc-status-strip>
 *   </tc-shell>
 *
 * Shell chrome is density-independent (DESIGN §6): top bar 36px, rail 44px, drawer 320px,
 * status 24px. `[` and `]` collapse the rail and drawer; the grid reflows, the drawer never
 * overlays the chart. The shell is always 100vh with overflow hidden; it defaults to
 * data-density="dense" and the drawer starts collapsed (monitor-first, DESIGN §1).
 * Events: `tc-layout` {detail: {rail, drawer}} after a toggle.
 */
import { define } from '../define.js';

                                         

export class TcShell extends HTMLElement {
  connectedCallback()       {
    if (!this.dataset.rail) this.dataset.rail = 'open';
    if (!this.dataset.drawer) this.dataset.drawer = 'collapsed';
    if (!this.hasAttribute('data-density')) this.setAttribute('data-density', 'dense');
  }

  get rail()        {
    return this.dataset.rail === 'collapsed' ? 'collapsed' : 'open';
  }

  get drawer()        {
    return this.dataset.drawer === 'collapsed' ? 'collapsed' : 'open';
  }

  toggleRail(force        )       {
    this.dataset.rail = force ?? (this.rail === 'open' ? 'collapsed' : 'open');
    this.#announce();
  }

  toggleDrawer(force        )       {
    this.dataset.drawer = force ?? (this.drawer === 'open' ? 'collapsed' : 'open');
    this.#announce();
  }

  #announce()       {
    this.dispatchEvent(new CustomEvent('tc-layout', { bubbles: true, detail: { rail: this.rail, drawer: this.drawer } }));
  }
}

define('tc-shell', TcShell);
