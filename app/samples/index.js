/**
 * index.html: the entry list. Loads the framework (so its CSS and elements are the same as on
 * every sample) and exposes the standard `window.__tc = { ready, audit }` hooks.
 */
import { isSamplePage, missingExports, TC } from './fw.js';

function ready()                {
  return new Promise      ((r) => requestAnimationFrame(() => r()));
}

function audit()                  {
  const links = [...document.querySelectorAll                   ('.sp-index__list a')].map((a) => a.getAttribute('href'));
  const de = document.documentElement;
  const checks = [
    { id: 'pages-linked', pass: links.length >= 5, detail: links.join(', ') },
    { id: 'framework-loaded', pass: typeof TC.createLayout === 'function', detail: `src/index.ts exports createLayout: ${typeof TC.createLayout}` },
    { id: 'zero-document-scroll', pass: de.scrollHeight <= innerHeight + 1, detail: `document ${de.scrollWidth}×${de.scrollHeight}; the list scrolls inside .sp-index` },
  ];
  return Promise.resolve({
    page: 'index',
    density: de.getAttribute('data-density'),
    viewport: { width: innerWidth, height: innerHeight, dpr: devicePixelRatio },
    pass: checks.every((c) => c.pass),
    checks,
    missing: [...missingExports],
  });
}

if (isSamplePage('index')) (window                               ).__tc = { ready: ready(), audit };
