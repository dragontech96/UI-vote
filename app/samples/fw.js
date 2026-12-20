/**
 * Framework adapter for the sample pages. One namespace import of the public barrel
 * (`../../src/index.ts`, which also registers every tc-* element), so a name the barrel does not
 * export is reported by `fw()` with a clear message instead of a module link error that would
 * blank the whole page.
 */
import * as TCns from '../../src/index.js';

// eslint-disable-next-line @typescript-eslint/no-explicit-any
export const TC      = TCns;

/** Names a page asked for that the barrel does not export (the in-page audit reports them). */
export const missingExports           = [];

/** A framework export by name; throws (and records the name) when the barrel lacks it. */
// eslint-disable-next-line @typescript-eslint/no-explicit-any
export function fw         (name        )    {
  const v = TC[name];
  if (v !== undefined) return v     ;
  if (!missingExports.includes(name)) missingExports.push(name);
  throw new Error(`sample pages: src/index.ts does not export "${name}" (BUILD-CONTRACT-v2 §2–3)`);
}

/**
 * True only on the sample page whose <body data-tc-sample="<name>"> asks for it (the same
 * guard as app/gallery.ts and data-tc-gallery), so importing a page module in node tests or from
 * another page boots nothing.
 */
export function isSamplePage(name        )          {
  return typeof document !== 'undefined' && document.body?.getAttribute('data-tc-sample') === name;
}

const tokCache = new Map                ();

/** A root-level token value (colours, fonts), cached for the page's lifetime. */
export function tok(name        )         {
  let v = tokCache.get(name);
  if (v === undefined) {
    v = getComputedStyle(document.documentElement).getPropertyValue(name).trim();
    tokCache.set(name, v);
  }
  return v;
}

/** A density-dependent px token resolved on a given element (nearest data-density wins). */
export function tokPx(name        , el          = document.documentElement)         {
  return Number.parseFloat(getComputedStyle(el).getPropertyValue(name)) || 0;
}

export function el                                       (tag   , cls         , text         )                           {
  const e = document.createElement(tag);
  if (cls) e.className = cls;
  if (text !== undefined) e.textContent = text;
  return e;
}
