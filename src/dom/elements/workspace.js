/**
 * <tc-workspace>: renders a Layout (core/layout.ts) as nested flex splits with <tc-splitter>
 * gaps, and one <tc-pane> per PaneNode (DESIGN §7.2). The page fills each pane when it mounts.
 *
 *   const ws = document.querySelector('tc-workspace');
 *   ws.addEventListener('tc-pane-mount', (e) => fill(e.detail.pane, e.detail.kind, e.detail.props));
 *   ws.layout = createLayout('monitor-2x2');
 *   await ws.save(vault);                       // layout:<id> + layout:last
 *   await ws.load(vault, 'monitor-2x2');
 *
 * Panes keep their element (and content) across layout changes when their id survives.
 * Each pane gets id, kind, group and data-density: the node's explicit density, otherwise the
 * one its kind resolves to (chart → chart; journal, notes, calendar → review; else dense), so
 * `pane.density` and the CSS cascade agree. Splitter drags, link badges, pane activation and
 * density changes (Alt+D, the header chip) are folded back into `layout`.
 *
 * Attribute: data-density (the default for anything that is not a pane).
 * Events: `tc-pane-mount` {id, kind, pane, props}, `tc-pane-unmount` {id},
 * `tc-layout-change` {layout}.
 */
import { resolveDensity } from '../../core/density.js';
import { loadLayoutFrom, panes, resizeSplit, saveLayoutTo, setActive, setDensity as setLayoutDensity, setGroup,                                             } from '../../core/layout.js';
                                                  
                                                                
import { isDensity } from '../../core/density.js';
                                                        
import { define, h } from '../define.js';
import { focus } from '../focus-dom.js';
import { linkBus } from '../raf.js';
import { onDensityChange,                          } from '../theme.js';
                                        
                                                              
import './pane.js';
import './splitter.js';

                                  
             
                         
               
                           
 

export class TcWorkspace extends HTMLElement {
  #layout                = null;
  #bus          = linkBus;
  #panes = new Map                ();
  #splits = new Map                                                      ();
  #flashOff = new Map                    ();
  #offDensity                      = null;
  #rendering = false;

  connectedCallback()       {
    this.addEventListener('tc-resize', this.#onResize);
    this.addEventListener('tc-link-change', this.#onLink);
    this.addEventListener('tc-pane-activate', this.#onActivate);
    this.#offDensity = onDensityChange(this.#onDensity);
    if (this.#layout && this.childElementCount === 0) this.#render();
  }

  disconnectedCallback()       {
    this.removeEventListener('tc-resize', this.#onResize);
    this.removeEventListener('tc-link-change', this.#onLink);
    this.removeEventListener('tc-pane-activate', this.#onActivate);
    this.#offDensity?.();
  }

  get layout()                {
    return this.#layout;
  }

  set layout(l        ) {
    this.#layout = l;
    this.#render();
    this.#changed();
  }

  /** The link bus panes join (default: the page-wide linkBus). */
  get bus()          {
    return this.#bus;
  }

  set bus(b         ) {
    for (const id of this.#panes.keys()) this.#bus.leave(id);
    this.#bus = b;
    for (const [id, el] of this.#panes) this.#joinBus(id, el);
  }

  pane(id        )                {
    return this.#panes.get(id) ?? null;
  }

  get activePane()         {
    return this.#layout?.active ?? '';
  }

  set activePane(id        ) {
    this.pane(id)?.activate();
  }

  /** Saves the current layout under `layout:<id>` (default: its own id) and marks it `layout:last`. */
  async save(vault           , id         )                {
    if (!this.#layout) throw new Error('tc-workspace has no layout to save');
    await saveLayoutTo(vault, this.#layout, Date.now(), id ?? this.#layout.id);
  }

  /** Loads `layout:<id>`, renders it and marks it `layout:last`. Throws LayoutError when missing. */
  async load(vault           , id        )                  {
    const l = await loadLayoutFrom(vault, id);
    this.layout = l;
    await saveLayoutTo(vault, l, Date.now(), id);
    return l;
  }

  #changed()       {
    if (this.#layout) this.dispatchEvent(new CustomEvent('tc-layout-change', { bubbles: true, detail: { layout: this.#layout } }));
  }

  #joinBus(id        , el        )       {
    this.#bus.join(id, el.group);
    if (this.#flashOff.has(id)) return;
    const offs = (['symbol', 'interval']         ).map((ch) => this.#bus.subscribe(id, ch, () => el.flashLink()));
    this.#flashOff.set(id, () => offs.forEach((f) => f()));
  }

  #render()       {
    const layout = this.#layout;
    if (!layout) return;
    this.#rendering = true;
    const old = this.#panes;
    const next = new Map                ();
    this.#splits = new Map();
    const mounted                            = [];

    const build = (node            , path          )              => {
      if (node.type === 'pane') {
        let el = old.get(node.id);
        if (!el) {
          el = document.createElement('tc-pane')          ;
          el.id = node.id;
          mounted.push([node, el]);
        }
        el.setAttribute('kind', node.kind);
        if (!el.hasAttribute('label')) el.setAttribute('label', node.id);
        el.group = node.group;
        el.setAttribute('data-density', resolveDensity(node.kind, node.density));
        next.set(node.id, el);
        return el;
      }
      const el = h('div', { class: 'tc-ws__split', attrs: { 'data-dir': node.dir } });
      const splitters               = [];
      node.children.forEach((c, i) => {
        if (i > 0) {
          const s = document.createElement('tc-splitter')              ;
          s.setAttribute('dir', node.dir);
          s.path = path;
          s.index = i - 1;
          s.sizes = [...node.sizes];
          splitters.push(s);
          el.append(s);
        }
        const child = build(c, [...path, i]);
        child.style.flex = `${node.sizes[i]} 1 0px`;
        el.append(child);
      });
      this.#splits.set(path.join('.'), { el, splitters });
      return el;
    };

    const root = build(layout.root, []);
    root.style.flex = '1 1 0px';
    this.replaceChildren(root);
    this.#panes = next;

    for (const [id, el] of old) {
      if (next.has(id)) continue;
      this.#flashOff.get(id)?.();
      this.#flashOff.delete(id);
      this.#bus.leave(id);
      if (this.#bus !== linkBus) linkBus.leave(id);
      if (focus.holders().pane === id) focus.release('pane', id);
      el.remove();
      this.dispatchEvent(new CustomEvent('tc-pane-unmount', { bubbles: true, detail: { id } }));
    }
    for (const [id, el] of next) this.#joinBus(id, el);
    this.#rendering = false;
    for (const [node, el] of mounted) {
      this.dispatchEvent(new CustomEvent                 ('tc-pane-mount', { bubbles: true, detail: { id: node.id, kind: node.kind, pane: el, props: { ...node.props } } }));
    }
    if (focus.holders().pane !== layout.active) this.pane(layout.active)?.activate();
  }

  #onResize = (e       )       => {
    const { path, sizes } = (e                             ).detail;
    if (!this.#layout) return;
    e.stopPropagation();
    this.#layout = resizeSplit(this.#layout, path, sizes);
    let node             = this.#layout.root;
    for (const i of path) node = (node                                          ).children[i] ;
    const entry = this.#splits.get(path.join('.'));
    if (entry && node.type === 'split') {
      const kids = [...entry.el.children].filter((c) => c.tagName !== 'TC-SPLITTER')                 ;
      kids.forEach((k, i) => (k.style.flex = `${node.sizes[i]} 1 0px`));
      for (const s of entry.splitters) s.sizes = [...node.sizes];
    }
    this.#changed();
  };

  #onLink = (e       )       => {
    const { id, group } = (e                                                  ).detail;
    if (this.#rendering || !id || !this.#layout || !this.#panes.has(id)) return;
    this.#bus.join(id, group);
    const node = panes(this.#layout).find((p) => p.id === id);
    if (!node || node.group === group) return;
    this.#layout = setGroup(this.#layout, id, group);
    this.#changed();
  };

  #onActivate = (e       )       => {
    const { id } = (e                               ).detail;
    if (!this.#layout || !this.#panes.has(id) || this.#layout.active === id) return;
    this.#layout = setActive(this.#layout, id);
    this.#changed();
  };

  #onDensity = ({ el, density }                     )       => {
    if (this.#rendering || !this.#layout || !(el instanceof HTMLElement) || !this.#panes.has(el.id) || this.#panes.get(el.id) !== el) return;
    const node = panes(this.#layout).find((p) => p.id === el.id) ;
    const explicit = isDensity(density) ? density : undefined;
    // Back to the kind default (or cleared): drop the explicit value and re-apply the default.
    const value = explicit === resolveDensity(node.kind) ? undefined : explicit;
    if (value === node.density) return;
    this.#layout = setLayoutDensity(this.#layout, el.id, value);
    if (density === null) el.setAttribute('data-density', resolveDensity(node.kind));
    this.#changed();
  };
}

define('tc-workspace', TcWorkspace);
