/**
 * Custom-element registration and two tiny DOM helpers every tc-* element uses.
 * Elements are light-DOM (no shadow roots): one global stylesheet, one data-density cascade.
 */

/** Registers a tag once; a second import of the same module is harmless. */
export function define(tag        , ctor                          )       {
  if (typeof customElements === 'undefined') return;
  if (!customElements.get(tag)) customElements.define(tag, ctor);
}

                        
                 
                
                                           
 

/** h('span', {class: 'num', text: '—'}, child…) */
export function h                                       (tag   , props        = {}, ...children                      )                           {
  const el = document.createElement(tag);
  if (props.class) el.className = props.class;
  if (props.text !== undefined) el.textContent = props.text;
  if (props.attrs) for (const [k, v] of Object.entries(props.attrs)) el.setAttribute(k, v);
  if (children.length) el.append(...children);
  return el;
}

/**
 * Writes textContent only when it changed. Live values tick every frame; skipping identical
 * writes avoids needless style and layout work (and there is never a transition on data).
 */
export function setText(el         , text        )       {
  if (el.textContent !== text) el.textContent = text;
}

/** Sets or removes an attribute only when the value changes. Null removes. */
export function setAttr(el         , name        , value               )       {
  if (value === null) {
    if (el.hasAttribute(name)) el.removeAttribute(name);
  } else if (el.getAttribute(name) !== value) {
    el.setAttribute(name, value);
  }
}

let seq = 0;

/** Gives an element an id if it has none (focus and link owners are element ids). */
export function ensureId(el         , prefix        )         {
  if (!el.id) el.id = `${prefix}-${++seq}`;
  return el.id;
}
