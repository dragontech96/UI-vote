/**
 * <tc-heat-matrix>: a correlation (or any square) matrix on the --heat-0…5 luminance ramp
 * (DESIGN §7.2, §7.4). Dense, mono tabular values, sticky row and column labels.
 *
 *   m.labels = ['ES1!', 'NQ1!', …];
 *   m.values = [[1, 0.92, …], …];          // values[row][col]; NaN/null renders —
 *   m.domain = [-1, 1];                     // linear onto heat-0 … heat-5
 *   m.highlight('NQ1!');                    // cyan tint on that row and column (linked symbol)
 *   m.addEventListener('tc-row-select', (e) => publish(e.detail.row.symbol));
 *
 * Click publishes the row symbol; Shift-click the column symbol. Event:
 * `tc-row-select` {detail: {index, row: {symbol}}} (bubbles), same shape as <tc-table>.
 */
import { fmtNum, NULL } from '../../core/format.js';
import { define, h, setAttr } from '../define.js';

/** Bucket 0–5 for v over [min, max]; null for missing values. */
export function heatBucket(v                           , [min, max]                           )                {
  if (v === null || v === undefined || !Number.isFinite(v)) return null;
  if (!(max > min)) return 0;
  return Math.max(0, Math.min(5, Math.floor(((v - min) / (max - min)) * 6)));
}

export class TcHeatMatrix extends HTMLElement {
  #labels           = [];
  #values             = [];
  #domain                   = [-1, 1];
  #highlight                = null;
  #grid                     = null;
  /** Decimal places for cell text. */
  dp = 2;

  connectedCallback()       {
    if (!this.#grid) {
      this.#grid = h('div', { class: 'tc-heat-matrix__grid', attrs: { role: 'grid' } });
      this.append(this.#grid);
      this.#grid.addEventListener('click', this.#onClick);
    }
    this.#render();
  }

  get labels()           {
    return this.#labels;
  }

  set labels(l                   ) {
    this.#labels = [...l];
    this.#render();
  }

  get values()             {
    return this.#values;
  }

  set values(v                                ) {
    this.#values = v.map((r) => [...r]);
    this.#render();
  }

  get domain()                   {
    return this.#domain;
  }

  set domain(d                           ) {
    this.#domain = [d[0], d[1]];
    this.#render();
  }

  /** Highlights the row and column of `symbol` (null clears). Never re-sorts. */
  highlight(symbol               )       {
    this.#highlight = symbol;
    if (!this.#grid) return;
    const i = symbol === null ? -1 : this.#labels.indexOf(symbol);
    for (const cell of this.#grid.querySelectorAll('[data-r]')) {
      const r = Number(cell.getAttribute('data-r'));
      const c = Number(cell.getAttribute('data-c'));
      setAttr(cell, 'data-highlight', i >= 0 && (r === i || c === i) ? '' : null);
    }
  }

  #render()       {
    const grid = this.#grid;
    if (!grid) return;
    const n = this.#labels.length;
    grid.style.setProperty('--tc-cols', String(n));
    const cells                = [h('span', { class: 'tc-heat-matrix__corner', attrs: { 'aria-hidden': 'true' } })];
    for (let c = 0; c < n; c++) cells.push(h('span', { class: 'tc-heat-matrix__col mono', text: this.#labels[c] , attrs: { role: 'columnheader', 'data-c': String(c), 'data-r': '-1' } }));
    for (let r = 0; r < n; r++) {
      cells.push(h('span', { class: 'tc-heat-matrix__row mono', text: this.#labels[r] , attrs: { role: 'rowheader', 'data-r': String(r), 'data-c': '-1' } }));
      for (let c = 0; c < n; c++) {
        const v = this.#values[r]?.[c];
        const bucket = heatBucket(v, this.#domain);
        const cell = h('span', {
          class: bucket === null ? 'tc-heat-matrix__cell num mono null' : 'tc-heat-matrix__cell num mono',
          text: bucket === null ? NULL : fmtNum(v , { dp: this.dp }),
          attrs: { role: 'gridcell', 'data-r': String(r), 'data-c': String(c), ...(bucket === null ? {} : { 'data-heat': String(bucket) }) },
        });
        cells.push(cell);
      }
    }
    grid.replaceChildren(...cells);
    this.highlight(this.#highlight);
  }

  #onClick = (e            )       => {
    const cell = (e.target           ).closest('[data-r]');
    if (!cell) return;
    const r = Number(cell.getAttribute('data-r'));
    const c = Number(cell.getAttribute('data-c'));
    const index = e.shiftKey && c >= 0 ? c : r >= 0 ? r : c;
    const symbol = this.#labels[index];
    if (symbol === undefined) return;
    this.dispatchEvent(new CustomEvent('tc-row-select', { bubbles: true, detail: { index, row: { symbol } } }));
  };
}

define('tc-heat-matrix', TcHeatMatrix);
