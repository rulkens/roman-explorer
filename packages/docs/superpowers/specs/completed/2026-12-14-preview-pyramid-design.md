# Preview pyramid for curated regions: design

Status: **approved shape, 2026-12-14.**
- **Asks:** UV2b (edges, histogram, shape, PR) and the chat rulings below.
- **Ground:** the ground check signed off four prep commits.
- **Packaging:** one PR, with the prep commits first.

Owner rulings are marked **owner**. Calls the owner did not make are marked *controller's call*, each with a one-line reason.

## Intent

**Person and job.** A visitor selects a wide area: more than `MAX_FULL_RES_TILES` (16, in `packages/explorer/src/utils/mosaic/mosaic.constants.ts`) skycells. They should see it in colour, made the same way as a full-resolution view, so the overview is worth looking at.

**Why.** Above 16 skycells the explorer shows MAST's quick-look PNGs.
- **owner:** they are "crap and can't really be properly used".
- `stpreview` stretches each one against its own 2nd–98th percentiles as an 8-bit `afmhot` image (see `packages/docs/research/reports/Roman preview image pipeline.md`), so neighbouring skycells never match.
- They cannot be recoloured by the recipe.

Our own pyramid already holds the right data at every scale; only the small levels need to reach the visitor.

## Goals, non-goals, anti-goals

- **Goals:**
  - Selections above 16 skycells inside curated regions draw L3–L5 of our own pyramid, through the same recipe and GPU path as full resolution. *Widened by [Big scenes build missing previews](#big-scenes-build-missing-previews-added-2026-12-14): a big selection anywhere draws L3–L5, building what it lacks.*
  - ~~Outside curated regions, a large selection shows outlines, and a skycell with no preview is striped.~~ *Superseded by [Big scenes build missing previews](#big-scenes-build-missing-previews-added-2026-12-14): it builds its missing previews, and a skycell is striped until one lands.*
  - The MAST quick-looks are gone.
- **Non-goals:**
  - Previews for the whole sky, at any level.
  - Production hosting.
  - Recreating NASA's retouching (blooming, ghosts, the "worm"); the parity report rules it out of reach.
  - Changing what areas of 16 skycells or fewer draw, apart from the shared visit rule.
- **Anti-goals:**
  - A second, preview-only colour path.
  - Any statistic computed per tile or per viewport.
  - ~~A store that grows without someone deciding to add a region.~~ *Superseded by [Big scenes build missing previews](#big-scenes-build-missing-previews-added-2026-12-14): a big selection anywhere adds its previews.*
  - A `kind: 'full' | 'preview'` field on stored levels or requests. Which levels are wanted is the client's choice; whether a level exists is the store's.

## Rulings

- **owner:** previews come from our own pyramid levels, not from MAST quick-looks. The quick-look path is removed from the explorer entirely.
- **owner:** only a hand-curated list of regions is cached, so the store does not balloon. Regions are added to the list by hand. The first are the six WFI fields of the 2026-12-07 press images. *Revised by [Big scenes build missing previews](#big-scenes-build-missing-previews-added-2026-12-14): regions now say what `build-previews` builds ahead; a big selection elsewhere builds its own.*
  - The seventh press image, Beta Carinae, is a Coronagraph Instrument test with no skycells.
- **owner:** a curated region gets only the preview levels, L3–L5. Full resolution keeps building on demand in the dev server.
- **owner:** previews are served locally only, by the dev server, through the existing `/levels/` endpoint (the owner leaned this way, and the ground check confirmed it). Hosting waits for a production story, and grill Q6 stays closed until then.
- **owner, on the controller's suggestion:** one coadd fills each skycell × filter pair. It is chosen once, at seed time, in `groupSkycells`, by the region's visit rule. Both full resolution and previews read that pick from the D1 `coadd` table.
  - **Default rule:** the longest exposure, as today.
  - **LMC:** its latest visit (**owner**). Its busiest F146 pair has 988 visits of 60–240 s.
  - Stacking is out of scope.
- ~~**owner:** outside curated regions, a selection above 16 skycells shows the coverage outline only.~~ *Superseded by [Big scenes build missing previews](#big-scenes-build-missing-previews-added-2026-12-14).*
- **owner:** a skycell with no preview behind it is striped, so "nothing to show" reads differently from "still loading".
  - *Controller's call:* stripes are per skycell, because a selection can straddle a region's border. They are thin diagonal hatching in a muted token colour.
- **owner (UV2b):** the edges file becomes one coarser file per coadd, not one per level. `EDGE_BIN` goes from 8 to 40, which takes the file from about 205 KB to about 10 KB.
- **owner (UV2b):** the histogram keeps its 16,384 bins.
  - **Why:** the `HISTOGRAM_BINS` comment records 16,384 as the measured minimum for pooled p5/p50 within 0.1σ, and it is about 7 KB gzipped.
  - **Supersedes:** this replaces the earlier "slim the histograms" ruling, which was made before that measurement was on the table.

- **owner (disk):** ASDF sources are streamed into memory and never written to disk, so the overnight preview build costs network (about 0.4 TB), not disk. ~~The previews add about 3.5 GB. The level cache gets no cap or eviction for now; the owner monitors it (13 GB for 446 coadds on 2026-12-14).~~ *Revised by [Big scenes build missing previews](#big-scenes-build-missing-previews-added-2026-12-14): the 3.5 GB covered the curated regions only; the cache now also grows with use. A 256-skycell selection is about 768 pairs × 0.5 MB (about 0.4 GB) of previews, plus about 100 MB of S3 download per pair (about 77 GB). Still no cap or eviction.*

- **owner (Uam8):** the selection cap `MAX_MOSAIC_SKYCELLS` rises from 64 to 256, so a whole press field fits one selection.

- **owner (2026-12-14):** single-filter pixel dropouts (salt-and-pepper NaN, seen in Orion F158 and F062) are filled in the Mask step, small holes only. Saturated cores and no-coverage areas stay as they are. This lands with the edges change as one cache rebuild.

## Approaches

1. **Reuse the store and the `/levels/` endpoint, with partial pyramids (chosen).**
   - **How:** a curated coadd's directory holds the manifest, the edges and L3–L5 only. A big selection's plan caps the finest level at 3.
   - **Why:** no new route and no new format. The from-scratch shape check reached the same design independently: one store, and no preview flag on the data.
2. **A separate preview store with its own manifest.**
   - **Rejected:** that is two answers to "which visit" and two copies of the metadata format.
3. **One edges file and one histogram per level** (the greenfield shape).
   - **Rejected for the edges (UV2b):** the client only wants one scalar per pair.
   - **Rejected for the histogram (UV2b):** a stretch that changes with the level drawn flickers on zoom, and that is an anti-goal.

## Design (post-refactor)

**Region list.**
- **Where:** `packages/data/regions.json`, checked in.
- **Entry shape:** `{ name, centre: [ra, dec], radiusDeg, visit?: 'latest' }`. Without `visit`, the longest exposure wins.
- *Controller's call:* explicit skycell names are too long to curate by hand, and polygons are more than the press fields need. Where regions overlap, the first in file order wins.

**Build.**
- **Command:** `npm run build-previews -w @roman-explorer/data` reads the region list and the seeded visit picks.
- **What it does:** for each coadd in a region, it runs the existing build (source, verify, mask, crop, bin) and writes the manifest, the edges and L3–L5 into the same `.data-cache/levels` store.
- **Histogram:** it is still taken at `HISTOGRAM_LEVEL` 2 during the build, so a preview-only coadd carries the same histogram as a full one.

**Partial pyramids in the dev server.**
- A manifest may exist with L0–L2 absent.
- A request for an absent level of such a coadd starts the ordinary full build, as a cold coadd does today, so a small selection inside a region still reaches full resolution.

**Seed.**
- `groupSkycells` picks a coadd per pair by its region's rule; `VISIT_RULES` is a registry with `longestExposure` and `latest`.
- `InventoryRow` gains `exposure_start_time`.
- `coadd.has_preview` is set from what the store holds at seed time: L3 present for that coadd. It records a fact, not a hope, so a failed build stays striped.
- **Order:** build first, seed second.
- **Next:** [`2026-12-14-visit-gap-fill-design.md`](../2026-12-14-visit-gap-fill-design.md) builds a pair from all its visits (draft, its own PR).

**Client.**
- `MosaicPlan` 'ok' carries `finestLevel`: 0 for 16 skycells or fewer, 3 above. `targetLevel` clamps to it, so the drawn level still follows the screen and stops at L3.
- ~~Above 16 skycells, the plan's tiles are the pairs with `hasPreview`. The rest are listed for striping.~~ *Superseded by [Big scenes build missing previews](#big-scenes-build-missing-previews-added-2026-12-14): tiles keep every pair, `toBuild` lists the unpreviewed, and `striped` the skycells with no previewed pair.*
- Seam offsets stay as they are: `pairOffset` reads the coarser edges file.

**Measured costs** (per coadd, averaged over 422 cached coadds): L3 410 KB · L4 105 KB · L5 27 KB · manifest 7 KB gzipped · edges about 10 KB after the change (205 KB today).

**Press-field totals** (within 0.6° of each centre):

| Field | Centre (RA, Dec) | Programs | Skycells | Pairs |
| --- | --- | --- | --- | --- |
| Carina (NGC 3324) | 159.3, −58.6 | 1059 | 187 | 1,496 |
| Galactic Centre | 266.4, −29.0 | 1054 | 227 | 1,564 |
| LMC | 80.9, −69.75 | 1018, 1006, 1008, 1028 | 179 | 1,411 |
| Abell 3128 | 52.47, −52.6 | 1061 | 116 | 580 |
| Fornax A | 50.67, −37.2 | 1060 | 127 | 508 |
| Orion | 83.82, −5.39 | 1083, 1028 | 210 | 1,050 |

That is about 6,600 pairs: about 3.5 GB at L3–L5, and about 0.4 TB downloaded from MAST once to build it.

**Whole inventory, for reference** (crawled 2026-12-12): 470,815 coadds, 113,666 pairs and 49,868 skycells. At one coadd per pair: L3 48 GB · L4 12 GB · L5 3 GB, from about 6.8 TB of source.

## Ground preparation

Signed off at the ground check (ask UV2b). Each prep is its own commit, landing before the feature commits.

1. **Delete the MAST quick-look path.**
   - **What goes:** `previewUrl`, `previewCache`, `showPreviewsSaga`, `uploadPreview`, `previewMesh`, the `isPreview` shader branch and the preview branch in `packDisplay`. That is 16 files, found by `rg -ln "previewUrl|previewCache|showPreviewsSaga|uploadPreview|previewMesh|isPreview|PREVIEW_" packages/explorer/src`.
   - **After:** `drawableLevel` returning null draws nothing.
   - **What it removes:** the float-versus-PNG branch at 5 sites.
2. **The plan carries `finestLevel`.**
   - **What goes:** the `streamsFloats` boolean (2 callers).
   - **After:** `targetLevel` clamps to the plan's finest level.
   - **What it removes:** a second branch on the 16-skycell check.
3. **The visit pick becomes a rule.**
   - **Change:** `beats` in `groupSkycells.ts` becomes the `VISIT_RULES` registry, and `InventoryRow` gains `exposure_start_time`.
   - **Behaviour:** nothing changes until a region names a rule.
4. **Coarser edges and small holes filled: one cache rebuild.** *Revised 2026-12-14:* the owner added the hole fill. Because a mask change needs the source again, the re-bin migration below is dropped: every cached coadd rebuilds from MAST, about 27 GB, overnight. The original item:
   - **Change:** `EDGE_BIN` goes from 8 to 40 and `LEVEL_MANIFEST_VERSION` is bumped.
   - **Migration:** a one-off migration re-bins each cached `edges.f32.gz` 5× (40 = 5 × 8) and rewrites its manifest, so the 446 cached coadds rebuild with no MAST re-download.

**Growth, in one line:** `regions.json` · the `build-previews` script · the `coadd.has_preview` migration with its seed column, worker select and `SkycellFilter.hasPreview` · `finestLevel: 3` above 16 skycells · striped skycells.

## Core fill and saturation mask (added 2026-12-14)

**Owner (asks S8k3, MC9U, V1C1):** this is the build-side half of the LRGB rework (research additions 2 and 5 in `packages/docs/research/reports/Processing practice and pipeline gaps.md`). It lands on this branch before the overnight preview run, so the run downloads every source only once. The shape was signed off at a refactor-ground check, and a greenfield cross-check agreed with it.

- **Averaging down the pyramid:** a +Infinity pixel gets weight 0 in the 2×2 mean (and in the edges bins). A block with no finite pixel is +Infinity if any pixel is +Infinity, otherwise NaN. So values still render on their own: an unfilled core stays white at every level, without growing a coarse pixel per level.
- **One hole pass:** each enclosed NaN island is classified by a `HOLE_RULES` row:
  - **saturated:** rim median ≥ `SATURATED_RIM_MIN`, filled up to 256 px;
  - **dropout:** everything else, filled up to `SMALL_HOLE_MAX_PX` = 6.
  Islands touching the image edge are no coverage and are never filled. A saturated island over its cap becomes +Infinity.
  A pixel more than `HOLE_FLOOR_SIGMAS` = 7 σ under the coadd's sky (median and MAD of a strided sample) is a hole too (added 2026-12-14). Fornax A's F158 core held 1-px values down to −3270 MJy/sr that drew as black circles with the fade off. The cut is sky-relative, not 0: some Orion F062 coadds sit at a sky of −1.5.
- **Fill:** pull-push from the hole's valid rim. It replaces the rim mean. A saturated core is never filled from +Infinity pixels.
- **Mask:** u8 per pixel. Bit 0 SAT: the pixel was saturated at L0, or, at a coarser level, any pixel of its block was. Bit 1 FILLED. The mask is set in one place (the hole pass), cropped with the core, OR-binned with each level, and chunked with the same gutter geometry.
- **On disk:** a sibling `L<k>/<cx>_<cy>.mask.gz` beside each chunk: an `RXM1` header and a u8 body, gzipped. The f16 chunk format and its readers are unchanged. No route and no client reader until a render step needs the mask. `LEVEL_MANIFEST_VERSION` 6.
- **Manifest version history:** v6 = the mask files beside each chunk; v7 = negative cold pixels below sky − 7σ are holes.
- **Cap measured:** on 4 coadds (Orion and Carina, F158 and F213), the p99 core diameter is 13–28 px. 256 px covers about 95% of islands on all four (`scratchpad/cores/`). The largest cores (400–1400 px) are the brightest stars; they stay +Infinity and draw white.
- **Measurements behind the constants** (`utils/source/source.constants.ts`):
  - `SATURATED_RIM_MIN` = 100 MJy/sr: over seven program-1020 coadds (F106, F129, F158), every core's rim median was ≥ 168, every masked pixel's ≤ 66 (galaxy) and about 0.4 in the sky. A size cap could not split them: sky holes reach 129 px, cores start at 1 px.
  - `SMALL_HOLE_MAX_PX` = 6: on two Orion F158 coadds (program 1083, 083m06x38y55 and x39y57), after the saturation mask, islands by size were 1 px 6446 / 8314, 2: 208 / 156, 3: 108 / 415, 4: 692 / 1268, 5: 118 / 459, 6: 843 / 911 (in a 3×3 box), then 7: 45 / 60 and a flat tail of tens per size up to a 1 M px coverage gap. The dropouts end at 6. They are NaN: neither coadd holds a 0.
  - `HOLE_FLOOR_SIGMAS` = 7: over 475 cached coadds' L0, the share of pixels below the floor drops from 2.9e-2 at 5 σ to 1.5e-4 at 7 σ, then barely moves (1.1e-4 at 10 σ). Orion F062 coadds sit at sky −1.5 and 0.06 with 93% and 48% of pixels negative, so the floor is sky-relative.
- **Left out:** the mask route and client texture; 2-bit packing; per-filter caps; skipping empty mask files; storing the original values of filled pixels.

## Big scenes build missing previews (added 2026-12-14)

**Owner (ask vzrK):** a selection above `MAX_FULL_RES_TILES` builds the previews it lacks, with progress on the area panel's Prepare rows. Until now (Task 11) those pairs were dropped from the plan and striped, and nothing built, so the rows showed nothing. **Owner:** "the data download should prioritize the cells that are in view, perhaps in a circular radius": builds and downloads go nearest the view centre first, and re-order as the view moves.

**Supersedes:** "outside curated regions, a selection above 16 skycells shows the coverage outline only", and the anti-goal "a store that grows without someone deciding to add a region". A big selection anywhere now adds L3–L5 sets (about 0.5 MB a pair) to the dev cache. Regions still decide what `build-previews` builds ahead and which visit fills a pair.

- **Plan:** above 16 tiles a tile keeps every mix pair, previewed or not. The plan lists `toBuild`, the pairs the scene may have to build: every pair at finest level 0, the unpreviewed ones above. `striped` is as before: the skycells with no previewed pair.
- **Request:** a manifest request carries the finest level the scene draws (`manifest.json?finest=<level>`). Which levels are wanted stays the client's choice; the request names a level, not a kind.
- **Build depth:** a cold build asked for a level ≥ `PREVIEW_FINEST_LEVEL` builds down to `PREVIEW_FINEST_LEVEL` only (the fast preview build of 644ef44). One asked for a finer level builds from L0.
  - So the store holds two shapes only, and `hasLevel(fileSetName, finest)` stays the one test of "built far enough" for both the skip and the start.
  - The store's write rule already keeps a fuller set over a partial one.
  - A queued build that has not started, asked again for a finer level, builds down to it.
- **Stripes mean "not here yet":** a striped skycell keeps its hatch until a manifest of one of its pairs lands, then it draws. A pair whose build fails stays striped. `has_preview` stays as seeded: a preview built locally answers its manifest 200 at once, so it draws without a reseed.
- **Progress:** the scene follows the builds of `toBuild` on the progress stream.
  - At `MAX_PROGRESS_COADDS` (128) or fewer it follows all of them, and the set never changes for the scene's life, so the rows count up.
  - Above that it follows the 128 nearest the view centre whose manifest has not landed. It picks again when the view settles, or when every followed build has settled (done or failed).
- **Nearest first, client:** one pure ordering ranks cells by the angle between the view centre and the cell's corner centroid. It orders the manifest requests (as today, now through the shared helper) and the followed builds. Chunks already go coarsest level first, nearest first.
  - On a settled view, a request still in flight but no longer among the first of its lane is aborted. A 202 poll for a coadd that panned away gives its slot to a nearer one.
- **Nearest first, server:** *controller's call:* the build queue starts the most recently asked queued build first, and drops a queued build nobody asked for in `QUEUED_BUILD_STALE_MS` (40 s, far over the client's poll gap: it polls a 202 every Retry-After, 2 s, with no backoff). A running build always finishes. A dropped build goes back to idle on the board.
  - **Why not an angular sort on the server:** the server knows neither the view nor a cold coadd's position. It would need the view centre on every request and poll, and a rank goes stale between polls anyway.
  - The client keeps only its nearest requests alive and polls each every Retry-After, so a live ask always outranks one it abandoned. *Revised at final review:* the poll used to back off to 16 s, which aged the oldest, nearest asks most, so freshest-first favoured far ones.
- **Build lane** (*revised at final review*, replacing a "left out"): manifests of coadds in `toBuild` have a lane of their own, `BUILD_LIMIT` (3) wide, beside the 2 for other manifests and edges (`nextRequests`). In the shared lane a cold manifest held its slot through every 202, so the browser check saw the Prepare rows sit at 0/N for about 30 s and builds run 1–2 at a time. Lane slots are not sockets: a request waiting between polls holds no connection.

## Left to the builder

- **Where the stripes are drawn.** Aladin's `graphicOverlay` polygons draw no fill, so the stripes may belong in the WebGPU overlay instead.
- **How the plan lists stripe-only skycells**, beside its tiles.
- **Whether `build-previews` keeps L0–L2 in memory only, or writes and then deletes them.**
