/**
 * <tc-link-badge>: the 18×18 link-group badge in a pane header (DESIGN §7.2): a --link-* dot
 * plus the group letter (never colour alone); a dash when unlinked. Click (or Enter/Space)
 * cycles A → B → C → D → none.
 *
 *   <tc-link-badge group="A"></tc-link-badge>
 *
 * Attribute: group (A–D; absent = unlinked). Event: `tc-link-change` {detail: {group}} (bubbles).
 */
import { LINK_GROUPS,                } from '../../tokens/tokens.js';
import { define, h, setText } from '../define.js';

export const nextGroup = (g           )            => (g === null ? 'A' : g === 'D' ? null : LINK_GROUPS[LINK_GROUPS.indexOf(g) + 1] );

export function parseGroup(v                           )            {
  return v === 'A' || v === 'B' || v === 'C' || v === 'D' ? v : null;
}

export class TcLinkBadge extends HTMLElement {
  static observedAttributes = ['group'];
  #letter                     = null;

  connectedCallback()       {
    if (!this.#letter) {
      this.#letter = h('span', { class: 'tc-link-badge__letter mono' });
      this.append(h('span', { class: 'tc-link-badge__dot', attrs: { 'aria-hidden': 'true' } }), this.#letter);
    }
    if (!this.hasAttribute('role')) this.setAttribute('role', 'button');
    if (!this.hasAttribute('tabindex')) this.tabIndex = 0;
    this.addEventListener('click', this.#onClick);
    this.addEventListener('keydown', this.#onKey);
    this.#sync();
  }

  disconnectedCallback()       {
    this.removeEventListener('click', this.#onClick);
    this.removeEventListener('keydown', this.#onKey);
  }

  attributeChangedCallback()       {
    this.#sync();
  }

  get group()            {
    return parseGroup(this.getAttribute('group'));
  }

  set group(g           ) {
    if (g === null) this.removeAttribute('group');
    else this.setAttribute('group', g);
  }

  #sync()       {
    const g = this.group;
    if (this.#letter) setText(this.#letter, g ?? '–');
    this.setAttribute('aria-label', g ? `Link group ${g} (click to change)` : 'Unlinked (click to link)');
    this.title = g ? `Link group ${g} · Alt+1–4 join · Alt+0 unlink` : 'Unlinked · Alt+1–4 join';
  }

  #onClick = (e       )       => {
    e.stopPropagation();
    this.group = nextGroup(this.group);
    this.dispatchEvent(new CustomEvent('tc-link-change', { bubbles: true, detail: { group: this.group } }));
  };

  #onKey = (e               )       => {
    if (e.target !== this || (e.key !== 'Enter' && e.key !== ' ')) return;
    e.preventDefault();
    e.stopPropagation();
    this.click();
  };
}

define('tc-link-badge', TcLinkBadge);
