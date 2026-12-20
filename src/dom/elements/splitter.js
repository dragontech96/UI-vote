/**
 * <tc-splitter>: the divider between two children of a layout split (DESIGN §7.2). It is the
 * pane gap itself (1px in dense, the --surface-1 base shows through) with a 6px hit zone.
 * <tc-workspace> creates one per gap and sets `path`, `index` and `sizes`.
 *
 * Drag moves the boundary between child `index` and `index + 1`; double-click asks for equal
 * sizes. Attribute: dir (`row` = vertical bar between side-by-side panes, `col` = horizontal).
 * Event: `tc-resize` {detail: {path, sizes}} (bubbles; the workspace applies resizeSplit).
 */
import { MIN_SIZE } from '../../core/layout.js';
import { define } from '../define.js';

                               
                 
                  
 

export class TcSplitter extends HTMLElement {
  /** Child-index path of the split this splitter belongs to. */
  path           = [];
  /** The gap index: between child `index` and `index + 1`. */
  index = 0;
  /** Current sizes of the split (set by the workspace after every change). */
  sizes           = [];
  #drag                                                                      = null;

  connectedCallback()       {
    if (!this.hasAttribute('role')) this.setAttribute('role', 'separator');
    this.setAttribute('aria-orientation', this.dir === 'row' ? 'vertical' : 'horizontal');
    this.addEventListener('pointerdown', this.#onDown);
    this.addEventListener('pointermove', this.#onMove);
    this.addEventListener('pointerup', this.#onUp);
    this.addEventListener('pointercancel', this.#onUp);
    this.addEventListener('dblclick', this.#onDbl);
  }

  disconnectedCallback()       {
    this.removeEventListener('pointerdown', this.#onDown);
    this.removeEventListener('pointermove', this.#onMove);
    this.removeEventListener('pointerup', this.#onUp);
    this.removeEventListener('pointercancel', this.#onUp);
    this.removeEventListener('dblclick', this.#onDbl);
  }

  get dir()                {
    return this.getAttribute('dir') === 'col' ? 'col' : 'row';
  }

  #emit(sizes          )       {
    this.dispatchEvent(new CustomEvent              ('tc-resize', { bubbles: true, detail: { path: [...this.path], sizes } }));
  }

  #onDown = (e              )       => {
    if (e.button !== 0 || !this.parentElement) return;
    e.preventDefault();
    e.stopPropagation();
    const r = this.parentElement.getBoundingClientRect();
    let splitters = 0;
    for (const c of this.parentElement.children) if (c.tagName === 'TC-SPLITTER') splitters += this.dir === 'row' ? c.getBoundingClientRect().width : c.getBoundingClientRect().height;
    const total = (this.dir === 'row' ? r.width : r.height) - splitters;
    this.#drag = { start: this.dir === 'row' ? e.clientX : e.clientY, id: e.pointerId, total: Math.max(1, total), base: [...this.sizes] };
    this.setPointerCapture?.(e.pointerId);
    this.setAttribute('data-dragging', '');
  };

  #onMove = (e              )       => {
    const d = this.#drag;
    if (!d || e.pointerId !== d.id) return;
    const delta = ((this.dir === 'row' ? e.clientX : e.clientY) - d.start) / d.total;
    const i = this.index;
    const pair = d.base[i]  + d.base[i + 1] ;
    const a = Math.min(pair - MIN_SIZE, Math.max(MIN_SIZE, d.base[i]  + delta));
    const sizes = [...d.base];
    sizes[i] = a;
    sizes[i + 1] = pair - a;
    this.#emit(sizes);
  };

  #onUp = (e              )       => {
    if (!this.#drag || e.pointerId !== this.#drag.id) return;
    this.releasePointerCapture?.(e.pointerId);
    this.#drag = null;
    this.removeAttribute('data-dragging');
  };

  #onDbl = (e            )       => {
    e.stopPropagation();
    const n = this.sizes.length || 2;
    this.#emit(Array.from({ length: n }, () => 1 / n));
  };
}

define('tc-splitter', TcSplitter);
