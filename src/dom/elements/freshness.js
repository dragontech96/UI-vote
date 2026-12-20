/**
 * <tc-freshness>: Local Vault freshness badge (DESIGN §2.2), placed in the top bar right beside
 * the symbol selector. A 6px status dot plus a tabular age label; clicking opens a non-blocking
 * provenance popover (cached rows, footprint, last sync UTC, source hash, `Sync Delta`).
 *
 *   fresh.source = { lastSyncMs, barIntervalMs: 60_000, liveSocket: false, online: true, feedPaused: false };
 *   fresh.vault = vaultPort;          // optional: fills the popover from vault.stats()
 *   fresh.addEventListener('tc-sync-delta', () => sync());
 *
 * The state comes from core freshness(); the dot colour is chosen in CSS by data-state
 * (fresh|aging|stale|offline) using --status-* aliases, never --dir-*. Re-evaluates once a second.
 */
import { freshness,                                     } from '../../core/freshness.js';
import { fmtCompact, fmtCount, NULL } from '../../core/format.js';
import { utcStamp } from '../../core/time.js';
                                                                            
import { define, h, setAttr, setText } from '../define.js';
import { frames } from '../raf.js';
                                              
import './popover.js';

                                                            

const OFFLINE                  = { lastSyncMs: null, barIntervalMs: 60_000, liveSocket: false, online: false, feedPaused: false };

export class TcFreshness extends HTMLElement {
  #source                  = OFFLINE;
  #vault                   = null;
  #now               = () => Date.now();
  #last                   = null;
  #offFrame                      = null;
  #lastSecond = -1;
  #els                                                                                                                             = null;

  connectedCallback()       {
    if (!this.#els) this.#build();
    this.#offFrame ??= frames.add(() => {
      const s = Math.floor(this.#now() / 1000);
      if (s !== this.#lastSecond) this.refresh();
    });
    this.refresh();
  }

  disconnectedCallback()       {
    this.#offFrame?.();
    this.#offFrame = null;
  }

  get source()                  {
    return this.#source;
  }

  set source(s                 ) {
    this.#source = s;
    this.refresh();
  }

  set vault(v                  ) {
    this.#vault = v;
  }

  /** Clock override for demos and the gallery's freshness states. */
  set now(fn              ) {
    this.#now = fn;
    this.refresh();
  }

  get freshness()                   {
    return this.#last;
  }

  refresh()       {
    if (!this.#els) return;
    const nowMs = this.#now();
    this.#lastSecond = Math.floor(nowMs / 1000);
    const f = freshness({ ...this.#source, nowMs });
    this.#last = f;
    setAttr(this, 'data-state', f.state);
    setText(this.#els.label, f.label);
  }

  async #fillPopover()                {
    const els = this.#els ;
    let stats                    = null;
    try {
      stats = this.#vault ? await this.#vault.stats() : null;
    } catch {
      stats = null;
    }
    const bytes = stats ? fmtCompact(stats.bytes) : null;
    setText(els.rows, stats ? fmtCount(stats.rows) : NULL);
    setText(els.bytes, bytes ? `${bytes.value} ${bytes.suffix}B` : NULL);
    setText(els.sync, stats?.lastSyncUtc ? utcStamp(stats.lastSyncUtc) : NULL);
    setText(els.hash, stats?.sourceHash ?? NULL);
  }

  #build()       {
    const button = h('button', { class: 'tc-freshness__btn', attrs: { type: 'button', 'aria-haspopup': 'dialog' } });
    const label = h('span', { class: 'tc-freshness__label num' });
    button.append(h('span', { class: 'tc-dot', attrs: { 'aria-hidden': 'true' } }), label);

    const row = (name        , value             ) => h('div', { class: 'tc-popover__row' }, h('span', { class: 'tc-popover__key', text: name }), value);
    const rows = h('span', { class: 'num' });
    const bytes = h('span', { class: 'num' });
    const sync = h('span', { class: 'num mono' });
    const hash = h('span', { class: 'mono tc-popover__hash' });
    const syncDelta = h('button', { class: 'tc-btn', text: 'Sync Delta', attrs: { type: 'button' } });
    const pop = document.createElement('tc-popover')             ;
    pop.setAttribute('aria-label', 'Local Vault provenance');
    pop.append(
      h('div', { class: 'tc-popover__title', text: 'Local Vault' }),
      row('Cached rows', rows),
      row('Footprint', bytes),
      row('Last sync', sync),
      row('Source', hash),
      h('div', { class: 'tc-popover__actions' }, syncDelta),
    );
    this.#els = { label, pop, rows, bytes, sync, hash };
    this.classList.add('tc-anchor');
    this.append(button, pop);

    button.addEventListener('click', () => {
      pop.toggle();
      button.setAttribute('aria-expanded', String(pop.isOpen));
      if (pop.isOpen) void this.#fillPopover();
    });
    syncDelta.addEventListener('click', () => this.dispatchEvent(new CustomEvent('tc-sync-delta', { bubbles: true })));
  }
}

define('tc-freshness', TcFreshness);
