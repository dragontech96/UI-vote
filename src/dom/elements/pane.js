/**
 * <tc-pane>: a chart or view pane (DESIGN §7.2). Header over a body that painters fill:
 *
 *   [link badge] [title] [kind] … [controls] [density chip] [⋯]
 *
 *   <tc-pane id="c1" label="ES1! · 1m" kind="chart" group="A"></tc-pane>
 *   pane.body.append(canvas…);  pane.controls.append(chip…);
 *
 * Attributes: label, kind (PaneKind), group (A–D; absent = unlinked), data-density (explicit;
 * otherwise inherited, see core/density.ts for the per-kind default a workspace applies),
 * data-live ("true" shows the bar-close countdown), data-active-pane (mirrored from the focus
 * registry; never set it by hand).
 *
 * Focus: tabindex=0, so Tab cycles panes with the cyan :focus-visible ring. Enter or a click
 * activates the pane: it claims 'pane' in the shared FocusRegistry, and focus-dom mirrors that
 * onto data-active-pane (1px --border-active outline). Exactly one pane holds it.
 * The pane joins the page-wide linkBus under its id and group.
 * Events: `tc-pane-activate` {id}, `tc-link-change` {id, group}, `tc-pane-menu` {id} (⋯ button).
 */
import { isDensity } from '../../core/density.js';
                                                     
                                                                 
import { define, ensureId, h, setText } from '../define.js';
import { focus, mirrorFocus } from '../focus-dom.js';
import { linkBus } from '../raf.js';
import { cssVar, densityOf, onDensityChange, setDensity } from '../theme.js';
import { nextGroup, parseGroup,                  } from './link-badge.js';
import './link-badge.js';

const NEXT_DENSITY                           = { dense: 'chart', chart: 'review', review: 'dense' };

export class TcPane extends HTMLElement {
  static observedAttributes = ['label', 'kind', 'group', 'data-density'];
  #header                     = null;
  #badge                     = null;
  #title                     = null;
  #kind                     = null;
  #controls                     = null;
  #densityBtn                           = null;
  #body                     = null;
  #offDensity                      = null;
  #flashTimer                                           ;

  connectedCallback()       {
    ensureId(this, 'tc-pane');
    mirrorFocus();
    if (!this.hasAttribute('tabindex')) this.tabIndex = 0;
    if (!this.hasAttribute('role')) this.setAttribute('role', 'region');
    if (!this.#body) this.#build();
    this.addEventListener('pointerdown', this.#onPointer);
    this.addEventListener('keydown', this.#onKey);
    this.addEventListener('tc-link-change', this.#onBadge);
    this.#offDensity = onDensityChange(() => this.#syncDensity());
    linkBus.join(this.id, this.group);
    // Re-apply the outline if this pane already was the active one before it was (re)attached.
    if (focus.holders().pane === this.id) this.setAttribute('data-active-pane', '');
    this.#syncAll();
  }

  disconnectedCallback()       {
    this.removeEventListener('pointerdown', this.#onPointer);
    this.removeEventListener('keydown', this.#onKey);
    this.removeEventListener('tc-link-change', this.#onBadge);
    this.#offDensity?.();
    clearTimeout(this.#flashTimer);
  }

  attributeChangedCallback(name        , old               , value               )       {
    if (name === 'group') {
      if (this.isConnected && this.id) linkBus.join(this.id, this.group);
      if (this.#badge) this.#badge.group = this.group;
      if (this.isConnected && parseGroup(old) !== parseGroup(value)) {
        this.dispatchEvent(new CustomEvent('tc-link-change', { bubbles: true, detail: { id: this.id, group: this.group } }));
      }
      return;
    }
    this.#syncAll();
  }

  get kind()                  {
    return (this.getAttribute('kind')                   ) ?? null;
  }

  set kind(k                 ) {
    if (k === null) this.removeAttribute('kind');
    else this.setAttribute('kind', k);
  }

  get group()            {
    return parseGroup(this.getAttribute('group'));
  }

  set group(g           ) {
    if (g === null) this.removeAttribute('group');
    else this.setAttribute('group', g);
  }

  /** Effective density (nearest [data-density], this pane included). */
  get density()          {
    return densityOf(this);
  }

  get header()              {
    if (!this.#body) this.#build();
    return this.#header ;
  }

  /** Right side of the header, before the density chip: interval chips, toggles. */
  get controls()              {
    if (!this.#body) this.#build();
    return this.#controls ;
  }

  /** Positioned container for canvases, tables, HUD, axis tags and the DS badge. */
  get body()              {
    if (!this.#body) this.#build();
    return this.#body ;
  }

  get active()          {
    return this.hasAttribute('data-active-pane');
  }

  /** Makes this the single active pane (releasing whichever pane had it). */
  activate()       {
    focus.claim('pane', ensureId(this, 'tc-pane'));
    this.dispatchEvent(new CustomEvent('tc-pane-activate', { bubbles: true, detail: { id: this.id } }));
  }

  /** A → B → C → D → none → A. */
  cycleGroup()       {
    this.group = nextGroup(this.group);
  }

  /** Shows the link colour on the header's bottom rule for --motion-chrome (a linked update arrived). */
  flashLink()       {
    if (this.group === null) return;
    this.setAttribute('data-link-flash', '');
    clearTimeout(this.#flashTimer);
    const ms = Number.parseFloat(cssVar('--motion-chrome', this)) || 0;
    this.#flashTimer = setTimeout(() => this.removeAttribute('data-link-flash'), Math.max(ms, 16));
  }

  #build()       {
    this.#badge = document.createElement('tc-link-badge')               ;
    this.#title = h('span', { class: 'tc-pane__title mono' });
    this.#kind = h('span', { class: 'tc-pane__kind' });
    this.#controls = h('span', { class: 'tc-pane__controls' });
    this.#densityBtn = h('button', { class: 'tc-pane__density', attrs: { type: 'button', title: 'Density (Alt+D)' } });
    this.#densityBtn.addEventListener('click', (e) => {
      e.stopPropagation();
      setDensity(this, NEXT_DENSITY[this.density]);
    });
    const menu = h('button', { class: 'tc-pane__menu', text: '⋯', attrs: { type: 'button', 'aria-label': 'Pane menu' } });
    menu.addEventListener('click', (e) => {
      e.stopPropagation();
      this.dispatchEvent(new CustomEvent('tc-pane-menu', { bubbles: true, detail: { id: this.id } }));
    });
    this.#header = h('div', { class: 'tc-pane__header' }, this.#badge, this.#title, this.#kind, this.#controls, this.#densityBtn, menu);
    this.#body = h('div', { class: 'tc-pane__body' });
    this.append(this.#header, this.#body);
  }

  #syncAll()       {
    const label = this.getAttribute('label') ?? '';
    if (this.#title) setText(this.#title, label);
    if (this.#kind) setText(this.#kind, this.kind ?? '');
    if (this.#badge) this.#badge.group = this.group;
    this.setAttribute('aria-label', label || this.kind || 'Pane');
    this.#syncDensity();
  }

  #syncDensity()       {
    if (!this.#densityBtn) return;
    const d = this.density;
    setText(this.#densityBtn, d);
    this.#densityBtn.setAttribute('aria-label', `Density ${d}${isDensity(this.getAttribute('data-density')) ? '' : ' (inherited)'}; click to change`);
  }

  #onBadge = (e       )       => {
    if (e.target === this) return;
    // The badge's own event: re-announce it as this pane's change (with the pane id).
    e.stopPropagation();
    this.group = (e                                     ).detail.group;
  };

  #onPointer = (e              )       => {
    if (e.button === 0 && !this.active) this.activate();
  };

  #onKey = (e               )       => {
    if (e.target === this && e.key === 'Enter' && !this.active) this.activate();
  };
}

define('tc-pane', TcPane);
