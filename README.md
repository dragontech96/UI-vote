# Tao Coalesco · UI vote (Style A vs Hybrid B-core)

A static snapshot of two candidate UIs for the Tao Coalesco trading dashboard, exported so they can be compared
and voted on in any browser:

- **Style A**: the v2 framework (`app/samples/`): dense panes, a linked chart and table, keyboard first.
- **Style B**: the HKEX dashboard as-is (`app/prototypes/`): the faithful static port it started from.
- **Hybrid B-core**: the HKEX dashboard style (`app/hybrid-b/`): cards, chips and static tables.
- **Report**: `app/report/index.html`, the graded comparison (22 points over 5 weighted criteria).

## Data notice

All market data in this export is **synthetic sample data** (seeded generator, seed 20261220). It is not real market
data and must not be used for trading. The one page that embeds real rows (the B as-is 大市沽空 snapshot) is replaced by
a "not exported" stub.

## How to compare and vote

1. Open `index.html`.
2. Use the two boxes at the top of any page: **風格 Style** (A / B / Hybrid B) and **頁面 Page** (that style's pages, plus Report & Compare), then press **Go**. A page with no twin in the new style opens its closest match or that style's index.
3. Read the report, then open `app/hybrid-b/compare.html` and `app/prototypes/compare.html` to see the UIs side by side.

## Hosting

Static site: open `index.html` or serve the folder with any static file server. On a GitHub Pages project site every
URL is relative, so it works under the repository path; `.nojekyll` keeps files served as they are.

## Regenerate

From the private repo's `workspace/` folder: `node scripts/export-ui-vote.ts`. The output is deterministic.
