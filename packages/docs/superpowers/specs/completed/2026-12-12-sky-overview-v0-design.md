# Sky overview v0 — design

Status: approved 2026-12-12; amended same day (data backend, owner ruling) · rulings: [grill session](../../../grill-sessions/product-direction-2026-12-12.md)

## Intent

The smallest thing worth looking at: the whole sky, with every Roman skycell outlined; select an area and see what Roman took there, in colour. No ASDF parsing and no pipeline yet. We look at it, then design the composites.

## What you see

UI rulings (owner, 2026-12-12): **full-bleed sky with floating panels** · **Shift-drag a box to select an area (a plain drag pans); click = one skycell, Shift-click adds or removes** · **area shows a quick-colour mosaic on the sky + compact filter coverage** · **outline colour = filter count**.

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
- Shift-drag a box: every skycell it touches is selected. Click: just that skycell; Shift-click adds or removes one. Esc clears.
- Coverage line: each filter present, with how many selected skycells have it (`F146·4` = only 4 of 12), plus programs and typical exposure.
- Quick colour: for each selected skycell, MAST's preview PNGs for the R/G/B filters are stacked into one colour image and laid on the sky at the skycell's corners. Opacity slider. Default R/G/B: three spread filters the area has (prefer F158/F129/F106). *My call.*
- Expect seams between skycells: each MAST preview has its own stretch. Fine for v0; fixing them is what real composites are for.
- Outline colour = number of filters the skycell has (1–8), dim to bright: bright marks composite material.
- Hover a skycell: name, program, filters, exposure.
- Zoomed out: Roman's coverage shows as a MOC layer (filled HEALPix cells). Zoomed in (field of view at or under a threshold): the skycell outlines in view are fetched and drawn. A box drawn while zoomed out fetches the skycells under it first.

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
    src/buildIndex.ts                      node (tsx): mast/inventory.jsonl → build/seed.sql + explorer/public/data/coverage.moc.json
    mast/, build/                          raw crawl output, generated seed (gitignored)
  api/        @roman-explorer/api        Cloudflare Worker + D1: the skycell index API (wrangler dev locally)
  docs/       @roman-explorer/docs       specs, plans, grill sessions (moved from docs/)
```

- Done 2026-12-12: `data/` and `docs/` live in `packages/`; skill defaults that write to `docs/superpowers/…` use `packages/docs/superpowers/…`.

## Data backend

Owner rulings (2026-12-12): the index is too big to ship whole (24.5 MB from commissioning alone; survey data multiplies it), so it lives in a database and the explorer asks for what is in view.

- **D1 is an index of MAST, not a mirror.** It holds what the explorer draws and chooses with: one row per skycell, the best coadd per skycell × filter, program titles. MAST stays the source of truth: detail (every visit, L1/L2 exposures, metadata) comes live from the MAST search API through a Worker passthrough when a feature needs it (MAST fails CORS preflight). Not in v0. Files load straight from S3 (CORS `*`).
- **Spatial key: HEALPix NESTED.** Each skycell stores `hp`, the order-9 pixel of its centre (6.9′ pixel, ≥ a 4.6′ skycell). The client turns the view (centre + radius, padded by one skycell radius) into a cover of coarse HEALPix cells and sends it as order-9 ranges; NESTED makes each coarse cell one contiguous range. No RA/Dec boxes, so the 0/360 seam and the poles need no special case. Library: `@hscmap/healpix` 1.4.12 (MIT): `vec2pix_nest`, `query_disc_inclusive_nest`.
- **Coverage: one MOC per filter count** (JSON `{ "1": Moc, … "8": Moc }`, each `{ [order]: number[] }` NESTED and normalised: four complete siblings collapse into the parent). The builder takes, per skycell, the order-11 pixels (1.7′) whose centre lies inside its polygon, counts the distinct filters per pixel over overlapping skycells, and writes `explorer/public/data/coverage.moc.json` (about 0.26 MB, gitignored). Aladin draws one filled MOC per count in the outline colour ramp. In production it moves to R2; deployment is out of v0.
- **One shape end to end.** The API answers with the `Skycell` type below, so hover needs no second request.
- **Ingestion.** `npm run build-index` streams the crawl, groups skycells (`groupSkycells`), writes `packages/data/build/seed.sql` and the MOC; `npm run seed` loads the SQL into local D1 (`wrangler d1 execute --local`). Schema by wrangler migration in `packages/api`. Best coadd per filter: longest exposure, ties broken by higher program then `fileSetName`, so rebuilds are deterministic.
- **API.** `GET /api/skycells?hp=<a-b,c-d,…>` → `{ skycells: Skycell[] }`, or `{ tooWide: true }` above a row cap (the client keeps the MOC only). Vite proxies `/api` to `wrangler dev`.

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
- In the explorer, fetched skycells live in a resource cache (merge by name), never in the store; the store holds a generation counter and the fetch status. A saga fetches on view changes, skipping cells already fetched.

## Ground preparation

Checked with `refactor-ground` (greenfield cross-check by a fresh agent; owner signed off 2026-12-12).

- **Prep, its own commit first:** the skycell index holder becomes a growing cache. `SkycellIndex { list, byName }` (set once) → `SkycellCache { byName, fetchedRanges }` with a merge; `indexLoaded` → `skycellsMerged`; `drawOutlinesSaga` redraws per merge instead of once; hover and selection read the cache. Still fed by the old JSON, so behaviour is unchanged.
- **Growth after it:** `packages/api` (Worker, D1 migration, one endpoint) · seed + MOC writers in `packages/data` · a `view` variant on `SkyEvent` and `showCoverage` on `SkyAdapter` · the viewport saga · Vite `/api` proxy · a second entry in `.claude/dev-servers.json`.
- **Rejected:** RA/Dec bounding-box columns (seam and pole special cases; the MOC needs HEALPix anyway); a slim list row plus a detail endpoint (a second type and request for ≤ 8 coadd rows); skycells in the Redux store.

## Added after approval

The view lives in the URL hash (`ra`, `dec`, `fov`, optional `rot`), read on load, written when the view settles and followed on `hashchange`. The mosaic shows a progress row and says when tiles fail and how to retry. The debug panel (layers: background, coverage, constellations) is open by default. Hover fills the whole cell. Details are in plan Task 10.

## Conventions

[`packages/docs/superpowers/conventions/`](../../conventions/) (imported from skymap) and the rules in `.claude/rules/`: `type` aliases, no barrels, one symbol per file, comment budget. State follows [`intent.md`](../../conventions/intent.md): intent in the store, derived values in selectors, effects in sagas.

## How it gets built

| Phase | Skill / convention |
|---|---|
| Plan | `superpowers:writing-plans`, overridden by [`plan-style.md`](../../conventions/plan-style.md) (contract code yes, implementation code no) |
| Plan review | `entanglement-radar` over the plan, for any section teaching a special case or a "must remember to" |
| Execute | `superpowers:subagent-driven-development` under [`sdd-execution.md`](../../conventions/sdd-execution.md): Sonnet implementers in a worktree (`wt`) |
| Components | `create-component` before creating or changing any `packages/explorer/src/components/**` file |
| Look | `frontend-design` for the floating panels, legend and area panel |
| Tests | `superpowers:test-driven-development` only where things can break, per [`testing.md`](../../conventions/testing.md): `s_region` parsing, the skycell index, box → skycell selection |
| Run and see | `dev`, then `example-skills:webapp-testing` (Playwright screenshot → a dash check for the owner) |
| Before PR | `comment-audit`, `deletion-audit`, then `feature-done` |

## Non-goals

Box select and multi-select are desktop-only in v0 (they need Shift); touch selects one skycell by tap. A touch gesture is a follow-up (owner ruling, 2026-12-12). Also: ASDF reading, mosaics, pyramids, remix, deployment (D1 runs locally under `wrangler dev`), the MAST detail passthrough, the skymap integration. They come after we've looked at v0. Recon for them is parked in [2026-12-12-browser-galaxy-cutouts-design.md](2026-12-12-browser-galaxy-cutouts-design.md).

## Left to the builder

- The field-of-view threshold for drawing outlines and the API row cap: start at 6° and 5,000, tune by eye.
- Laying preview images on the sky: Aladin Lite's image overlay with a WCS built from the skycell corners. If the API can't, fall back to showing the mosaic in the panel.
- Box selection: Aladin Lite's selector, switched on while Shift is held (built that way; no own box).
- Cap on mosaic size (e.g. 64 skycells) so a huge box doesn't fetch hundreds of 2 MB PNGs.
- The filter-count colour ramp: legible on the DSS and 2MASS backdrops.
- Which sky backdrop is the default.
