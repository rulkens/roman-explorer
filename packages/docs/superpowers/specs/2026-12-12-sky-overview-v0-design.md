# Sky overview v0 — design

Status: draft for approval · 2026-12-12 · rulings: [grill session](../../grill-sessions/product-direction-2026-12-12.md)

## Intent

The smallest thing worth looking at: the whole sky, with every Roman skycell outlined; select an area and see what Roman took there, in colour. No ASDF parsing and no pipeline yet. We look at it, then design the composites.

## What you see

UI rulings (owner, 2026-12-12): **full-bleed sky with floating panels** · **drag a box to select an area; click = one skycell** · **area shows a quick-colour mosaic on the sky + compact filter coverage** · **outline colour = filter count**.

```
┌─────────────────────────────────────────────────────────────────────────────┐
│ [🔍 search NGC 2862…]                                ┌ Area · 12 skycells ──┐│
│                                                      │ F062 F087 F106 F129  ││
│        real sky backdrop (DSS colour / 2MASS)        │ F158 F184 F213 F146·4││
│        + Roman skycells outlined                     │ 1020 · 1.6 ks/filter ││
│            ┌╌╌╌╌╌╌╌╌╌╌╌╌┐                            │                      ││
│            ╎ quick-colour╎ ← MAST previews,          │ R [F158▾] G [F129▾]  ││
│            ╎ mosaic      ╎   laid on the sky         │ B [F106▾]  opacity ─●││
│            └╌╌╌╌╌╌╌╌╌╌╌╌┘                            └──────────────────────┘│
│ filters 1 ▁▂▃▅▇ 8  (legend)                                                  │
└─────────────────────────────────────────────────────────────────────────────┘
```

- Sky fills the screen. Search, legend and the area panel float over it; the panel appears once something is selected.
- Drag a box: every skycell it touches is selected. Click: just that skycell.
- Coverage line: each filter present, with how many selected skycells have it (`F146·4` = only 4 of 12), plus programs and typical exposure.
- Quick colour: for each selected skycell, MAST's preview PNGs for the R/G/B filters are stacked into one colour image and laid on the sky at the skycell's corners. Opacity slider. Default R/G/B: three spread filters the area has (prefer F158/F129/F106). *My call.*
- Expect seams between skycells: each MAST preview has its own stretch. Fine for v0; fixing them is what real composites are for.
- Outline colour = number of filters the skycell has (1–8), dim to bright: bright marks composite material.
- Hover a skycell: name, program, filters, exposure.

## Approaches considered

| | Sky view | Trade-off | |
|---|---|---|---|
| A | **Aladin Lite v3** (CDS, LGPL-3.0) | Real sky backdrop, polygon overlays, click events, zoom to arcsec, all in one npm package. Cost: a big dependency we don't own | **Picked** |
| B | Own canvas map (d3-geo, ISC) | Small, ours. Cost: no sky backdrop or deep zoom without building them | Dropped |
| C | Skymap's WebGPU renderer | Our renderer. Cost: heavy coupling before we know what we want | Dropped |

## Repo shape

npm workspaces, mirroring skymap (`packages/*`, `type: module`, Node ≥ 24, `@roman-explorer/*` private packages consumed as TS source).

```
package.json            workspaces + root scripts that forward to packages: dev, build, typecheck, test, build-index
tsconfig.base.json
packages/
  explorer/   @roman-explorer/explorer   Vite + React + TS + Redux Toolkit + redux-saga app (skymap's versions)
  data/       @roman-explorer/data       everything data: the crawl, raw MAST rows, the index builder
    scripts/mast_inventory.py              crawl, kept as is for now (it works)
    src/buildIndex.ts                      node (tsx): mast/inventory.jsonl → explorer/public/data/skycells.json
    mast/                                  raw crawl output (gitignored)
  docs/       @roman-explorer/docs       specs, plans, grill sessions (moved from docs/)
```

- Done 2026-12-12: `data/` and `docs/` live in `packages/`; skill defaults that write to `docs/superpowers/…` use `packages/docs/superpowers/…`.

## Data: `skycells.json`

Built from the crawl (`packages/data/mast/inventory.jsonl`, L3 rows only). One entry per skycell:

```ts
type Skycell = {
  name: string;                        // "142p27x59y40"
  corners: [number, number][];         // ICRS degrees, from s_region
  programs: { id: number; title: string }[];
  filters: {
    filter: string;                    // "F158"
    fileSetName: string;               // longest exposure among visits
    program: number;
    exposureTime: number;
  }[];
};
```

- Preview URL: `https://stpubdata.s3.us-east-1.amazonaws.com/roman/public/<program>/L3/<fileSetName>_preview.png` (CORS `*`, verified).
- Generated, not committed (gitignored) while v0 is local only.

## Conventions

[`packages/docs/superpowers/conventions/`](../conventions/) (imported from skymap) and the rules in `.claude/rules/`: `type` aliases, no barrels, one symbol per file, comment budget. State follows [`intent.md`](../conventions/intent.md): intent in the store, derived values in selectors, effects in sagas.

## How it gets built

| Phase | Skill / convention |
|---|---|
| Plan | `superpowers:writing-plans`, overridden by [`plan-style.md`](../conventions/plan-style.md) (contract code yes, implementation code no) |
| Plan review | `entanglement-radar` over the plan, for any section teaching a special case or a "must remember to" |
| Execute | `superpowers:subagent-driven-development` under [`sdd-execution.md`](../conventions/sdd-execution.md): Sonnet implementers in a worktree (`wt`) |
| Components | `create-component` before creating or changing any `packages/explorer/src/components/**` file |
| Look | `frontend-design` for the floating panels, legend and area panel |
| Tests | `superpowers:test-driven-development` only where things can break, per [`testing.md`](../conventions/testing.md): `s_region` parsing, the skycell index, box → skycell selection |
| Run and see | `dev`, then `example-skills:webapp-testing` (Playwright screenshot → a dash check for the owner) |
| Before PR | `comment-audit`, `deletion-audit`, then `feature-done` |

## Non-goals

ASDF reading, mosaics, pyramids, remix, deployment, the skymap integration. They come after we've looked at v0. Recon for them is parked in [2026-12-12-browser-galaxy-cutouts-design.md](2026-12-12-browser-galaxy-cutouts-design.md).

## Left to the builder

- Footprint rendering at ~10–20k polygons: if slow when zoomed out, merge per visit or draw centres at low zoom.
- Laying preview images on the sky: Aladin Lite's image overlay with a WCS built from the skycell corners. If the API can't, fall back to showing the mosaic in the panel.
- Box selection: Aladin Lite has a selection mode; use it if it returns the sky box, else draw our own.
- Cap on mosaic size (e.g. 64 skycells) so a huge box doesn't fetch hundreds of 2 MB PNGs.
- The filter-count colour ramp: legible on the DSS and 2MASS backdrops.
- Which sky backdrop is the default.
