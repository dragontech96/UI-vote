/**
 * <tc-progress-pill>: the Worker/Wasm progress pill (DESIGN §2.1). Lives in the right segment of
 * <tc-status-strip>. Never blocks or dims anything; there is no spinner.
 *
 *   pill.pool = pool;   // subscribes to pool.events()
 *
 * State comes only from core pillReduce; rendering only from pillView(state). While the pill is
 * pending, visible or completing it feeds {type:'tick', t} once per animation frame, so the
 * 150ms reveal, 2s cancel and 600ms hold happen on frame boundaries. Retry resubmits the job
 * whose id is state.failedId. Attributes for tests and the audit: data-state (the phase) and
 * data-show ("true"|"false").
 */
                                                       
                                                         
import { HIDDEN, pillReduce, pillView,                                               } from '../../core/progress-pill.js';
import { define, h, setAttr, setText } from '../define.js';
import { frames } from '../raf.js';

export class TcProgressPill extends HTMLElement {
  #state            = HIDDEN;
  #pool                 = null;
  #offPool                      = null;
  #offFrame                      = null;
  #built = false;
  #els    
                     
                      
                       
                              
                             
                               
                       
                      
   ;

  connectedCallback()       {
    if (!this.#built) this.#build();
    this.#render();
  }

  disconnectedCallback()       {
    this.#offFrame?.();
    this.#offFrame = null;
  }

  get pool()                 {
    return this.#pool;
  }

  set pool(pool                ) {
    this.#offPool?.();
    this.#pool = pool;
    this.#offPool = pool ? pool.events((e          ) => this.feed(e)) : null;
  }

  get state()            {
    return this.#state;
  }

  get view()           {
    return pillView(this.#state);
  }

  /** Feeds one input to the reducer and re-renders. Public so a page can drive it without a pool. */
  feed(input           )       {
    this.#state = pillReduce(this.#state, input);
    this.#syncTicker();
    this.#render();
  }

  #syncTicker()       {
    const phase = this.#state.phase;
    const busy = phase === 'pending' || phase === 'visible' || phase === 'completing';
    if (busy && !this.#offFrame) this.#offFrame = frames.add(() => this.feed({ type: 'tick', t: performance.now() }));
    else if (!busy && this.#offFrame) {
      this.#offFrame();
      this.#offFrame = null;
    }
  }

  #build()       {
    this.#built = true;
    this.setAttribute('role', 'status');
    this.setAttribute('aria-live', 'polite');
    const els = {
      dot: h('span', { class: 'tc-dot', attrs: { 'aria-hidden': 'true' } }),
      text: h('span', { class: 'tc-progress-pill__text num mono' }),
      count: h('span', { class: 'tc-progress-pill__count num' }),
      cancel: h('button', { class: 'tc-progress-pill__btn', text: '×', attrs: { type: 'button', 'aria-label': 'Cancel jobs' } }),
      retry: h('button', { class: 'tc-progress-pill__btn tc-progress-pill__retry', text: 'Retry', attrs: { type: 'button' } }),
      dismiss: h('button', { class: 'tc-progress-pill__btn', text: '×', attrs: { type: 'button', 'aria-label': 'Dismiss' } }),
      track: h('span', { class: 'tc-progress-pill__track', attrs: { 'aria-hidden': 'true' } }),
      list: h('ul', { class: 'tc-progress-pill__list', attrs: { hidden: '' } }),
    };
    this.#els = els;
    const body = h('span', { class: 'tc-progress-pill__body' }, els.dot, els.text, els.count, els.cancel, els.retry, els.dismiss, els.track);
    this.append(body, els.list);

    els.cancel.addEventListener('click', (e) => {
      e.stopPropagation();
      for (const id of this.view.cancelable) this.#pool?.cancel(id);
    });
    els.retry.addEventListener('click', (e) => {
      e.stopPropagation();
      const failedId = this.#state.phase === 'failed' ? this.#state.failedId : null;
      this.feed({ type: 'retry' });
      if (failedId) this.#pool?.resubmit(failedId);
    });
    els.dismiss.addEventListener('click', (e) => {
      e.stopPropagation();
      this.feed({ type: 'dismiss' });
    });
    // Clicking the pill expands a compact upward list of the running jobs.
    body.addEventListener('click', () => {
      els.list.hidden = !els.list.hidden || this.#state.phase !== 'visible';
      this.#render();
    });
  }

  #render()       {
    if (!this.#built) return;
    const v = this.view;
    const els = this.#els;
    setAttr(this, 'data-state', this.#state.phase);
    setAttr(this, 'data-show', String(v.show));
    setAttr(this, 'aria-hidden', v.show ? null : 'true');
    setText(els.text, v.text);
    setText(els.count, v.count === null ? '' : `${v.count} jobs`);
    els.count.hidden = v.count === null;
    els.dot.hidden = v.dot === null;
    els.cancel.hidden = v.cancelable.length === 0;
    els.retry.hidden = !v.retry;
    els.dismiss.hidden = !v.retry;
    els.track.hidden = v.fraction === null;
    els.track.style.transform = `scaleX(${v.fraction ?? 0})`;

    const jobs = this.#state.phase === 'visible' ? this.#state.jobs : [];
    if (jobs.length === 0) els.list.hidden = true;
    if (!els.list.hidden) {
      els.list.replaceChildren(
        ...jobs.map((j) => h('li', { class: 'num mono', text: j.fraction === null ? j.label : `${j.label} · ${Math.round(j.fraction * 100)}%` })),
      );
    }
  }
}

define('tc-progress-pill', TcProgressPill);
