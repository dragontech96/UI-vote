/**
 * ui-switch.html: the one router behind every page's script-free UI switcher (plan ui-switch-r2-FINAL §2.3).
 * A page's `<form class="ui-switch" method="get" action="…/ui-switch.html">` sends `?to=<path relative to app/>`;
 * this module replaces the location with that path when it is one of the four page families, else it shows the
 * three fallback links. No fetch, no timers; boots only on `<body data-tc-switch="router">`.
 */

/** A page path relative to `app/`: one family folder, one `.html` file, an optional `#fragment`. */
export const TARGET_RE = /^(?:samples|hybrid-b|prototypes|report)\/[a-z0-9-]+\.html(?:#[a-z0-9-]+)?$/i;

/** The `to` parameter of a query string when it is an allowed target, else null. */
export function resolveSwitchTarget(search        )                {
  const to = new URLSearchParams(search).get('to');
  return to !== null && TARGET_RE.test(to) ? to : null;
}

if (typeof document !== 'undefined' && document.body?.dataset.tcSwitch === 'router') {
  const t = resolveSwitchTarget(location.search);
  if (t) location.replace(new URL(t, location.href).href);
  else document.getElementById('sw-msg') .textContent = 'Unknown target. Pick a UI:';
}
