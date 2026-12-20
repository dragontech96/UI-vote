/**
 * Public barrel. Pages and exemplars may import from here or from the module paths below; both
 * are documented. Importing this file registers every tc-* custom element.
 *
 * Deliberately NOT re-exported:
 * - core/downsample/lttb.ts and ohlc-agg.ts: UI calls planRender() only (audit rule).
 * - workers/compute.worker.ts: loaded by URL as a Worker, never imported by pages.
 * - tokens/emit-css.ts: build-time (scripts/gen-tokens.ts).
 */

// Tokens
export * from './tokens/tokens.js';

// Core (pure)
export * from './core/format.js';
export * from './core/time.js';
export * from './core/timeframe.js';
export * from './core/series.js';
export * from './core/scale.js';
export * from './core/downsample/plan.js';
export * from './core/badge.js';
export * from './core/freshness.js';
export * from './core/progress-pill.js';
export * from './core/keyboard.js';
export * from './core/link.js';
export * from './core/focus-registry.js';
export * from './core/layout.js';
export * from './core/palette.js';
export * from './core/viewport.js';
export * from './core/chart-stack.js';
export * from './core/density.js';
export * from './core/network-ledger.js';
export * from './core/dedupe.js';
export * from './core/jobs/types.js';
export * from './core/jobs/protocol.js';
export * from './core/jobs/pool.js';
export * from './core/jobs/registry.js';
export * from './core/ports/table-port.js';
export * from './core/ports/vault-port.js';
export * from './core/ports/memory-table.js';
export * from './core/ports/memory-vault.js';
export * from './core/ports/select.js';

// DOM adapters
export * from './dom/define.js';
export * from './dom/theme.js';
// core/layout.ts and dom/theme.ts both export setDensity: the barrel's setDensity is the DOM one
// (setDensity(el, density)); the layout edit is re-exported as setLayoutDensity(layout, paneId, density).
export { setDensity } from './dom/theme.js';
export { setDensity as setLayoutDensity } from './core/layout.js';
export * from './dom/raf.js';
export * from './dom/focus-dom.js';
export * from './dom/chart-controller.js';
export * from './dom/keyboard-adapter.js';
export * from './dom/network-guard.js';
export * from './dom/worker-transport.js';
export * from './dom/idb-vault.js';
export * from './dom/render-surface.js';
export * from './dom/crosshair-overlay.js';

// Elements (importing registers the tags)
export * from './dom/elements/shell.js';
export * from './dom/elements/top-bar.js';
export * from './dom/elements/status-strip.js';
export * from './dom/elements/progress-pill.js';
export * from './dom/elements/freshness.js';
export * from './dom/elements/popover.js';
export * from './dom/elements/chip.js';
export * from './dom/elements/table.js';
export * from './dom/elements/hud.js';
export * from './dom/elements/axis-tag.js';
export * from './dom/elements/ds-badge.js';
export * from './dom/elements/pane.js';
export * from './dom/elements/link-badge.js';
export * from './dom/elements/splitter.js';
export * from './dom/elements/workspace.js';
export * from './dom/elements/command-palette.js';
export * from './dom/elements/heat-matrix.js';
