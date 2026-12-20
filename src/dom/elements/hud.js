/**
 * <tc-hud>: borderless two-line OHLCV legend, 8px inset top-left of a chart (DESIGN §7.1).
 * Never a boxed opaque card over candles. Fields have fixed ch widths so digits never jitter.
 *
 *   hud.setMeta({ symbol: 'ES1!', tf: '1m', venue: 'CME' });
 *   hud.setBar({ o, h, l, c, ref: prevClose }, 2);      // delta = c − ref (default ref = o)
 *   hud.setIndicators([{ label: 'SMA 20', value: 5912.4 }, { label: 'Vol', value: 48_900, compact: true }]);
 *
 * Line 1: SYMBOL · TF · Venue  O … H … L … C …  −79.00 pts (−0.13%). Only the delta is directional.
 * Line 2: indicator readouts; the chevron collapses it (data-collapsed).
 */
import { fmtCompact, fmtDelta, fmtNum, fmtPct,            } from '../../core/format.js';
import { define, h, setAttr, setText } from '../define.js';

                         
           
           
           
           
                                                                        
              
 

                               
                
               
              
                         
                    
 

export class TcHud extends HTMLElement {
  #indicatorKey                = null;
  #indicatorEls                                           = [];
  #els   
                        
                    
                       
                   
                   
                   
                   
                       
                     
                       
                               
           = null;

  connectedCallback()       {
    if (this.#els) return;
    const field = (k        ) => {
      const v = h('span', { class: 'tc-hud__v num' });
      return [h('span', { class: 'tc-hud__k', text: k }), v]         ;
    };
    const [ok, o] = field('O');
    const [hk, hv] = field('H');
    const [lk, l] = field('L');
    const [ck, c] = field('C');
    const els = {
      symbol: h('span', { class: 'tc-hud__symbol mono' }),
      tf: h('span', { class: 'tc-hud__meta' }),
      venue: h('span', { class: 'tc-hud__meta' }),
      o,
      h: hv,
      l,
      c,
      delta: h('span', { class: 'tc-hud__delta delta num' }),
      pct: h('span', { class: 'tc-hud__pct delta num' }),
      line2: h('div', { class: 'tc-hud__line tc-hud__line--2' }),
      chevron: h('button', { class: 'tc-hud__chevron', text: '⌄', attrs: { type: 'button', 'aria-label': 'Toggle indicator readouts', 'aria-expanded': 'true' } }),
    };
    this.#els = els;
    const line1 = h(
      'div',
      { class: 'tc-hud__line' },
      els.symbol, els.tf, els.venue,
      ok, o, hk, hv, lk, l, ck, c,
      els.delta, h('span', { class: 'unit', text: 'pts' }), els.pct,
    );
    this.append(line1, h('div', { class: 'tc-hud__row2' }, els.chevron, els.line2));
    els.chevron.addEventListener('click', () => {
      const collapsed = this.toggleAttribute('data-collapsed');
      els.chevron.setAttribute('aria-expanded', String(!collapsed));
    });
  }

  setMeta({ symbol, tf, venue }                                                )       {
    if (!this.#els) return;
    setText(this.#els.symbol, symbol);
    setText(this.#els.tf, tf);
    setText(this.#els.venue, venue ?? '');
  }

  setBar(bar        , dp = 2)       {
    const els = this.#els;
    if (!els) return;
    setText(els.o, fmtNum(bar.o, { dp }));
    setText(els.h, fmtNum(bar.h, { dp }));
    setText(els.l, fmtNum(bar.l, { dp }));
    setText(els.c, fmtNum(bar.c, { dp }));
    const ref = bar.ref ?? bar.o;
    const ok = typeof bar.c === 'number' && typeof ref === 'number';
    const d = fmtDelta(ok ? bar.c  - ref  : null, { dp });
    setText(els.delta, d.text);
    setAttr(els.delta, 'data-dir', d.dir);
    setText(els.pct, `(${fmtPct(ok && ref !== 0 ? ((bar.c  - ref ) / ref ) * 100 : null, { dp: 2, signed: true })})`);
    setAttr(els.pct, 'data-dir', d.dir);
  }

  /** Rebuilds line 2 only when the labels change; otherwise rewrites the values in place. */
  setIndicators(items                         )       {
    const els = this.#els;
    if (!els) return;
    const key = items.map((it) => it.label).join('\u0000');
    if (key === this.#indicatorKey) {
      items.forEach((it, i) => {
        const value = it.compact ? fmtCompact(it.value) : { value: fmtNum(it.value, { dp: it.dp ?? 2 }), suffix: '' };
        const [v, u] = this.#indicatorEls[i] ;
        setText(v, value.value);
        if (u) setText(u, value.suffix);
      });
      return;
    }
    this.#indicatorKey = key;
    this.#indicatorEls = [];
    const parts         = [];
    items.forEach((it, i) => {
      if (i > 0) parts.push(h('span', { class: 'tc-hud__sep', text: '·' }));
      const value = it.compact ? fmtCompact(it.value) : { value: fmtNum(it.value, { dp: it.dp ?? 2 }), suffix: '' };
      const v = h('span', { class: 'tc-hud__v num', text: value.value });
      const u = it.compact ? h('span', { class: 'unit', text: value.suffix }) : null;
      this.#indicatorEls.push([v, u]);
      parts.push(h('span', { class: 'tc-hud__k', text: it.label }), v, ...(u ? [u] : []));
    });
    els.line2.replaceChildren(...parts);
  }
}

define('tc-hud', TcHud);
