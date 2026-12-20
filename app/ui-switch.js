/**
 * ui-switch.html: the one router behind every page's script-free UI switcher (plan ui-switch-r3-agy-neon-high §4).
 * A page's `<form class="ui-switch" method="get" action="…/ui-switch.html">` sends `style`, `page` and `from`
 * (or the legacy `to`); app/ui-catalogue.ts resolves them to a page path and this module replaces the location,
 * else it shows the fallback links. No fetch, no timers; boots only on `<body data-tc-switch="router">`.
 */

import { resolveSwitchTarget } from './ui-catalogue.js';

export { TARGET_RE, resolveSwitchTarget } from './ui-catalogue.js';

if (typeof document !== 'undefined' && document.body?.dataset.tcSwitch === 'router') {
  const t = resolveSwitchTarget(location.search);
  if (t) location.replace(new URL(t, location.href).href);
  else document.getElementById('sw-msg') .textContent = 'Unknown target. Pick a UI:';
}
