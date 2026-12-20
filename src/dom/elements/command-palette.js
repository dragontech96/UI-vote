/**
 * <tc-command-palette>: the one ⌘K overlay (DESIGN §8.1). Anchored under the top bar, centred,
 * min(560px, 92vw), --surface-5 with a --border-strong frame; ≤ 10 rows at dense --row-h.
 * No backdrop, no dimming, never a full-screen layer.
 *
 *   <tc-command-palette></tc-command-palette>     (once per page, anywhere in the body)
 *   palette.items = [{ id: 'ES1!', kind: 'ticker', label: 'ES1!', keywords: ['spx'], hint: 'CME' }, …];
 *   palette.addEventListener('tc-palette-run', (e) => run(e.detail.item, e.detail.newPane));
 *
 * Driven by `tc-kb` effects from dom/keyboard-adapter.ts (openPalette, updatePalette,
 * closePalette, runPalette), so typing never needs a focused input. Ranking is
 * core/palette.ts rankCandidates over `items` with `mru` (most recent first; a run moves the
 * item to the front). open()/close() and row clicks also work by mouse; they announce
 * `tc-palette-state` so the keyboard reducer follows.
 *
 * Sets data-open ("true"/"false") and data-scope (all | ticker | view | layout | command | interval).
 * Event: `tc-palette-run` {detail: {item, newPane}}.
 */
                                                                
import { KIND_GLYPH, parseScope, rankCandidates,                                                      } from '../../core/palette.js';
import { define, h, setAttr, setText } from '../define.js';
import { PALETTE_STATE_EVENT } from '../keyboard-adapter.js';

const SCOPE_LABEL                               = { all: 'All', ticker: 'Ticker', view: 'View', layout: 'Layout', command: 'Command', interval: 'Interval' };
const MRU_MAX = 20;
const PREFIX_OF                                        = { command: '>', layout: '@', view: '#', interval: ':' };

                                   
                    
                   
 

export class TcCommandPalette extends HTMLElement {
  items                = [];
  mru           = [];
  #scope               = 'all';
  #buffer = '';
  #index = 0;
  #hits               = [];
  #els                                                                                           = null;

  #onKb = (e       )       => {
    const fx = (e                         ).detail;
    switch (fx.type) {
      case 'openPalette':
        this.#show(fx.scope, fx.buffer, 0);
        break;
      case 'updatePalette':
        this.#show(fx.scope, fx.buffer, fx.index);
        break;
      case 'runPalette':
        this.#show(fx.scope, fx.buffer, fx.index);
        this.#run(this.#index, fx.newPane);
        break;
      case 'closePalette':
        this.#hide();
        break;
    }
  };

  #onDocDown = (e       )       => {
    if (this.isOpen && e.target instanceof Node && !this.contains(e.target)) this.close();
  };

  connectedCallback()       {
    if (!this.#els) {
      this.#els = {
        scope: h('span', { class: 'tc-command-palette__scope' }),
        buffer: h('span', { class: 'tc-command-palette__buffer mono' }),
        hint: h('span', { class: 'tc-command-palette__keys', text: 'Tab scope · ↵ run · ⇧↵ new pane · Esc' }),
        list: h('ul', { class: 'tc-command-palette__list', attrs: { role: 'listbox', 'aria-label': 'Results' } }),
      };
      const search = h('div', { class: 'tc-command-palette__search', attrs: { role: 'combobox', 'aria-expanded': 'true', 'aria-haspopup': 'listbox' } }, this.#els.scope, this.#els.buffer, this.#els.hint);
      this.append(search, this.#els.list);
      this.#els.list.addEventListener('click', (e) => {
        const li = (e.target           ).closest('li[data-index]');
        if (!li) return;
        this.#run(Number(li.getAttribute('data-index')), (e              ).shiftKey);
        this.close();
      });
    }
    this.setAttribute('role', 'dialog');
    this.setAttribute('aria-modal', 'false');
    this.setAttribute('aria-label', 'Command palette');
    if (!this.hasAttribute('data-open')) this.setAttribute('data-open', 'false');
    document.addEventListener('tc-kb', this.#onKb);
    document.addEventListener('pointerdown', this.#onDocDown, true);
  }

  disconnectedCallback()       {
    document.removeEventListener('tc-kb', this.#onKb);
    document.removeEventListener('pointerdown', this.#onDocDown, true);
  }

  get isOpen()          {
    return this.getAttribute('data-open') === 'true';
  }

  /** Current ranked hits (empty while closed). */
  get hits()               {
    return this.#hits;
  }

  /** Opens by script or mouse; the keyboard reducer is told so typing continues in it. */
  open(scope               = 'all', buffer = '')       {
    this.#show(scope, buffer, 0);
    this.#announce({ scope, buffer, index: 0 });
  }

  close()       {
    if (!this.isOpen) return;
    this.#hide();
    this.#announce(null);
  }

  #announce(state                    )       {
    document.dispatchEvent(new CustomEvent(PALETTE_STATE_EVENT, { detail: state }));
  }

  #show(scope              , buffer        , index        )       {
    this.#scope = scope;
    this.#buffer = buffer;
    this.#hits = rankCandidates(buffer, this.items, { scope, mru: this.mru });
    this.#index = Math.max(0, Math.min(index, this.#hits.length - 1));
    setAttr(this, 'data-open', 'true');
    this.#render();
  }

  #hide()       {
    setAttr(this, 'data-open', 'false');
    this.#hits = [];
  }

  #run(index        , newPane         )       {
    const hit = this.#hits[Math.max(0, Math.min(index, this.#hits.length - 1))];
    if (!hit) return;
    this.mru = [hit.item.id, ...this.mru.filter((id) => id !== hit.item.id)].slice(0, MRU_MAX);
    this.dispatchEvent(new CustomEvent                  ('tc-palette-run', { bubbles: true, detail: { item: hit.item, newPane } }));
  }

  #render()       {
    const els = this.#els;
    if (!els) return;
    const typed = parseScope(this.#buffer).scope;
    const effective = typed !== 'all' ? typed : this.#scope;
    setAttr(this, 'data-scope', effective);
    setText(els.scope, SCOPE_LABEL[effective]);
    setText(els.buffer, (PREFIX_OF[this.#scope] ?? '') + this.#buffer);
    els.list.replaceChildren(
      ...this.#hits.map((hit, i) => {
        const label = h('span', { class: 'tc-command-palette__label' });
        let at = 0;
        for (const [a, b] of hit.ranges) {
          if (a > at) label.append(hit.item.label.slice(at, a));
          label.append(h('span', { class: 'tc-command-palette__match', text: hit.item.label.slice(a, b) }));
          at = b;
        }
        if (at < hit.item.label.length) label.append(hit.item.label.slice(at));
        const li = h(
          'li',
          { attrs: { role: 'option', 'data-index': String(i), 'data-kind': hit.item.kind, 'aria-selected': String(i === this.#index) } },
          h('span', { class: 'tc-command-palette__glyph', text: KIND_GLYPH[hit.item.kind], attrs: { 'aria-hidden': 'true' } }),
          label,
          h('span', { class: 'tc-command-palette__hint', text: hit.item.hint ?? (hit.via === 'mru' ? 'Recent' : '') }),
        );
        return li;
      }),
    );
    if (this.#hits.length === 0) els.list.append(h('li', { class: 'tc-command-palette__empty', text: this.#scope === 'interval' ? 'Interval: e.g. 5, 60, 1D' : 'No matches' }));
  }
}

define('tc-command-palette', TcCommandPalette);
