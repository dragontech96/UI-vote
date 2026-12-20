/**
 * <tc-status-strip>: the 24px bottom strip, density-independent (DESIGN §6).
 * Left: horizon presets (any child with data-region="horizon" is kept there).
 * Centre-right: UTC clock (HH:MM:SS, ticks once a second) and the session label.
 * Far right: the <tc-progress-pill> (created if the markup has none).
 *
 *   <tc-status-strip data-area="status" session="RTH · Open">
 *     <div data-region="horizon">…chips…</div>
 *   </tc-status-strip>
 *   strip.pill.pool = pool;
 */
import { utcClock } from '../../core/time.js';
import { define, h, setText } from '../define.js';
import { frames } from '../raf.js';
import { TcProgressPill } from './progress-pill.js';

export class TcStatusStrip extends HTMLElement {
  static observedAttributes = ['session'];
  #clock                     = null;
  #session                     = null;
  #offFrame                      = null;
  #lastSecond = -1;

  connectedCallback()       {
    if (!this.#clock) this.#build();
    this.#offFrame ??= frames.add(() => this.#tick());
  }

  disconnectedCallback()       {
    this.#offFrame?.();
    this.#offFrame = null;
  }

  attributeChangedCallback()       {
    if (this.#session) setText(this.#session, this.getAttribute('session') ?? '');
  }

  get pill()                 {
    let pill = this.querySelector('tc-progress-pill')                         ;
    if (!pill) {
      pill = document.createElement('tc-progress-pill')                  ;
      this.#region('pill').append(pill);
    }
    return pill;
  }

  #region(name        )              {
    let el = this.querySelector(`:scope > [data-region="${name}"]`)                      ;
    if (!el) {
      el = h('div', { attrs: { 'data-region': name } });
      this.append(el);
    }
    return el;
  }

  #build()       {
    this.setAttribute('role', 'contentinfo');
    const horizon = this.#region('horizon');
    const spacer = h('span', { class: 'tc-status-strip__spacer' });
    this.#clock = h('span', { class: 'tc-status-strip__clock num mono' });
    this.#session = h('span', { class: 'tc-status-strip__session', text: this.getAttribute('session') ?? '' });
    const clock = this.#region('clock');
    clock.append(this.#clock, h('span', { class: 'unit', text: 'UTC' }), this.#session);
    const pill = this.#region('pill');
    // Order: horizon | spacer | clock | pill, whatever order the markup used.
    this.append(horizon, spacer, clock, pill);
    void this.pill;
    this.#tick();
  }

  #tick()       {
    const now = Date.now();
    const second = Math.floor(now / 1000);
    if (second === this.#lastSecond || !this.#clock) return;
    this.#lastSecond = second;
    setText(this.#clock, utcClock(now));
  }
}

define('tc-status-strip', TcStatusStrip);
