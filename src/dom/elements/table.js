/**
 * <tc-table>: dense data table with fixed-row windowing (DESIGN §7.3).
 *
 *   table.columns = frame.columns;   // ColumnDef[] from a TablePort
 *   table.rows = frame.rows;         // any length; only the visible window is in the DOM
 *   table.total = frame.total;       // matched count shown in the sticky first header
 *   table.sort = { col: 'chg', dir: 'desc' };
 *   table.addEventListener('tc-sort', (e) => requery(e.detail));   // {col, dir}
 *   table.addEventListener('tc-row-select', (e) => focusSymbol(e.detail.row));  // {index, row}
 *   table.selectByKey('symbol', 'NQ1!');   // linked symbol arrived: select + scroll, no event, no re-sort
 *
 * Keyboard (scroller focused): ↑/↓ move the selection, Enter emits tc-row-select for it.
 *
 * Rules it enforces: row height is --row-h of the nearest [data-density] (26/32/40px); sticky header and sticky first
 * column; numbers right-aligned tabular with a 10px tertiary unit suffix; nulls render `—`;
 * only `delta` columns carry --dir-up/--dir-down (always with an explicit +/− sign); the active
 * sort column shows a cyan arrow; rows are never coloured green/red (selection is cyan tint).
 * The element sizes to its parent: give the parent a height.
 */
import { fmtCount, fmtDelta, fmtNum, NULL } from '../../core/format.js';
                                                                                    
import { define, h, setAttr, setText } from '../define.js';
import { cssPx, onDensityChange } from '../theme.js';

                             
              
                      
 

                                  
                
           
 

/** Rows rendered above and below the viewport. */
const OVERSCAN = 6;

                   
                           
                     
                    
 

export class TcTable extends HTMLElement {
  #columns              = [];
  #rows                 = [];
  #total                = null;
  #sort                 = null;
  #selected = -1;
  #rowH = 26;
  /** False until a rendered row was measured at the current density (borders add a hairline). */
  #measured = false;

  #scroll                 ;
  #colgroup                      ;
  #headRow                      ;
  #body                          ;
  #padTop                       ;
  #padBottom                       ;
  #pool                                                       = [];
  #count                     = null;
  #built = false;
  #ro                        = null;
  #offDensity                      = null;

  connectedCallback()       {
    if (!this.#built) this.#build();
    this.#rowH = cssPx('--row-h', this) || this.#rowH;
    this.#ro = new ResizeObserver(() => this.#renderWindow());
    this.#ro.observe(this.#scroll);
    this.#offDensity = onDensityChange(() => {
      this.#rowH = cssPx('--row-h', this) || this.#rowH;
      this.#measured = false;
      this.#renderWindow();
    });
    this.#renderHeader();
    this.#renderWindow();
  }

  disconnectedCallback()       {
    this.#ro?.disconnect();
    this.#offDensity?.();
  }

  get columns()              {
    return this.#columns;
  }

  set columns(cols                      ) {
    this.#columns = [...cols];
    this.#pool = []; // cell layout changed: rebuild row elements
    if (this.#built) {
      this.#body.replaceChildren(this.#padTop.parentElement , this.#padBottom.parentElement );
      this.#renderHeader();
      this.#renderWindow();
    }
  }

  get rows()                 {
    return this.#rows;
  }

  set rows(rows                ) {
    this.#rows = rows;
    this.#selected = -1;
    if (this.#built) {
      this.#renderCount();
      this.#renderWindow();
    }
  }

  /** Matched count for the header; defaults to rows.length. */
  set total(n               ) {
    this.#total = n;
    this.#renderCount();
  }

  get sort()                 {
    return this.#sort;
  }

  set sort(s                ) {
    this.#sort = s;
    if (this.#built) this.#renderHeader();
  }

  /** Index of the selected row, or -1. */
  get selectedIndex()         {
    return this.#selected;
  }

  /**
   * Selects the first row whose `col` equals `value` and scrolls it into view, without emitting
   * tc-row-select (a linked update must never re-publish) and without re-sorting or filtering.
   * Returns false (and clears the selection) when no row matches.
   */
  selectByKey(col        , value      )          {
    const i = this.#rows.findIndex((r) => r[col] === value);
    this.#selected = i;
    if (this.#built) {
      if (i >= 0) this.scrollToRow(i);
      this.#renderWindow();
    }
    return i >= 0;
  }

  /** Scrolls so row i is visible. */
  scrollToRow(i        )       {
    const top = i * this.#rowH;
    const view = this.#scroll.clientHeight - this.#headRow.offsetHeight;
    if (top < this.#scroll.scrollTop) this.#scroll.scrollTop = top;
    else if (top + this.#rowH > this.#scroll.scrollTop + view) this.#scroll.scrollTop = top + this.#rowH - view;
  }

  #build()       {
    this.#built = true;
    this.#scroll = h('div', { class: 'tc-table__scroll', attrs: { tabindex: '0' } });
    const table = h('table', { class: 'tc-table__grid' });
    this.#colgroup = document.createElement('colgroup');
    const thead = h('thead');
    this.#headRow = h('tr');
    thead.append(this.#headRow);
    this.#body = h('tbody');
    this.#padTop = h('td', { class: 'tc-table__pad' });
    this.#padBottom = h('td', { class: 'tc-table__pad' });
    this.#body.append(h('tr', { attrs: { 'aria-hidden': 'true' } }, this.#padTop), h('tr', { attrs: { 'aria-hidden': 'true' } }, this.#padBottom));
    table.append(this.#colgroup, thead, this.#body);
    this.#scroll.append(table);
    this.append(this.#scroll);

    this.#scroll.addEventListener('scroll', () => this.#renderWindow(), { passive: true });
    this.#scroll.addEventListener('keydown', (e) => {
      if (e.target !== this.#scroll || e.altKey || e.metaKey || e.ctrlKey) return;
      const n = this.#rows.length;
      if (n === 0) return;
      if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
        e.preventDefault();
        const step = e.key === 'ArrowDown' ? 1 : -1;
        this.#selected = Math.max(0, Math.min(n - 1, this.#selected < 0 ? 0 : this.#selected + step));
        this.scrollToRow(this.#selected);
        this.#renderWindow();
      } else if (e.key === 'Enter' && this.#selected >= 0) {
        e.preventDefault();
        e.stopPropagation();
        this.#emitSelect(this.#selected);
      }
    });
    this.#body.addEventListener('click', (e) => {
      const tr = (e.target           ).closest('tr[data-index]');
      if (!tr) return;
      const index = Number(tr.getAttribute('data-index'));
      this.#selected = index;
      this.#renderWindow();
      this.#emitSelect(index);
    });
  }

  #emitSelect(index        )       {
    this.dispatchEvent(new CustomEvent                 ('tc-row-select', { bubbles: true, detail: { index, row: this.#rows[index]  } }));
  }

  #renderHeader()       {
    const cols = this.#columns;
    this.#colgroup.replaceChildren(
      ...cols.map((c, i) => {
        const col = document.createElement('col');
        col.style.width = `${c.ch ?? (i === 0 ? 14 : c.type === 'number' ? 11 : 14)}ch`;
        return col;
      }),
    );
    this.#count = null;
    this.#headRow.replaceChildren(
      ...cols.map((c, i) => {
        const active = this.#sort?.col === c.key;
        const th = h('th', { attrs: { scope: 'col', 'data-key': c.key } });
        if (c.type === 'number') th.classList.add('num');
        setAttr(th, 'aria-sort', active ? (this.#sort .dir === 'asc' ? 'ascending' : 'descending') : null);
        const btn = h('button', { class: 'tc-table__sort', attrs: { type: 'button' } }, h('span', { text: c.label }));
        if (i === 0) {
          this.#count = h('span', { class: 'tc-table__count num' });
          btn.append(this.#count);
        }
        btn.append(h('span', { class: 'tc-table__arrow', text: active ? (this.#sort .dir === 'asc' ? '↑' : '↓') : '', attrs: { 'aria-hidden': 'true' } }));
        btn.addEventListener('click', () => {
          const dir                 = active && this.#sort .dir === 'desc' ? 'asc' : 'desc';
          this.dispatchEvent(new CustomEvent            ('tc-sort', { bubbles: true, detail: { col: c.key, dir } }));
        });
        th.append(btn);
        return th;
      }),
    );
    this.#padTop.colSpan = this.#padBottom.colSpan = Math.max(1, cols.length);
    this.#renderCount();
  }

  #renderCount()       {
    if (this.#count) setText(this.#count, fmtCount(this.#total ?? this.#rows.length));
  }

  #rowEl()                                                {
    const tr = document.createElement('tr');
    const cells = this.#columns.map((c, i) => {
      const td = document.createElement(i === 0 ? 'th' : 'td')                        ;
      if (i === 0) td.setAttribute('scope', 'row');
      if (c.type === 'number') td.classList.add('num');
      if (c.delta) td.classList.add('delta');
      const value = h('span');
      const unit = h('span', { class: 'unit' });
      td.append(value, unit);
      tr.append(td);
      return { td, value, unit };
    });
    return { tr, cells };
  }

  #writeCell(el         , c           , v                  )       {
    const missing = v === null || v === undefined || (typeof v === 'number' && !Number.isFinite(v));
    el.td.classList.toggle('null', missing);
    if (missing) {
      setText(el.value, NULL);
      setText(el.unit, '');
      if (c.delta) setAttr(el.td, 'data-dir', 'flat');
      return;
    }
    if (c.type === 'number' && typeof v === 'number') {
      if (c.delta) {
        const d = fmtDelta(v, { dp: c.dp ?? 2 });
        setText(el.value, d.text);
        setAttr(el.td, 'data-dir', d.dir);
      } else {
        setText(el.value, fmtNum(v, { dp: c.dp ?? 2 }));
      }
      setText(el.unit, c.unit ?? '');
      return;
    }
    setText(el.value, String(v));
    setText(el.unit, '');
  }

  #renderWindow()       {
    if (!this.#built || !this.isConnected) return;
    const n = this.#rows.length;
    const rowH = this.#rowH;
    const view = Math.max(0, this.#scroll.clientHeight - this.#headRow.offsetHeight);
    const first = Math.min(n, Math.max(0, Math.floor(this.#scroll.scrollTop / rowH) - OVERSCAN));
    const count = Math.max(0, Math.min(n - first, Math.ceil(view / rowH) + 2 * OVERSCAN));

    while (this.#pool.length < count) this.#pool.push(this.#rowEl());
    const frag = document.createDocumentFragment();
    for (let k = 0; k < count; k++) {
      const i = first + k;
      const { tr, cells } = this.#pool[k] ;
      const row = this.#rows[i] ;
      tr.setAttribute('data-index', String(i));
      setAttr(tr, 'aria-selected', i === this.#selected ? 'true' : null);
      for (let j = 0; j < this.#columns.length; j++) this.#writeCell(cells[j] , this.#columns[j] , row[this.#columns[j] .key]);
      frag.append(tr);
    }
    for (let k = count; k < this.#pool.length; k++) this.#pool[k] .tr.remove();

    this.#padTop.style.height = `${first * rowH}px`;
    this.#padBottom.style.height = `${(n - first - count) * rowH}px`;
    // Rows sit between the two pads, in order.
    this.#body.insertBefore(frag, this.#padBottom.parentElement);

    // Windowing math needs the real row pitch (--row-h plus the hairline), measured once per density.
    if (!this.#measured && count > 0) {
      this.#measured = true;
      const pitch = this.#pool[0] .tr.getBoundingClientRect().height;
      if (pitch > 0 && Math.abs(pitch - rowH) > 0.01) {
        this.#rowH = pitch;
        this.#renderWindow();
      }
    }
  }
}

define('tc-table', TcTable);
