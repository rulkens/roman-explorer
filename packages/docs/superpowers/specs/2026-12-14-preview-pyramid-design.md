# Preview pyramid for curated regions: design

Status: **draft 2026-12-14, design still in discussion.** This records the owner's rulings and the measurements so far. The open questions at the end must be settled before a plan is written.

Owner rulings are marked **owner**. Calls the owner did not make are marked *controller's proposal*, each with a one-line reason.

## Intent

**Person and job.** A visitor selects a wide area: more than `MAX_FLOAT_SKYCELLS` (16, in `packages/explorer/src/utils/mosaic/mosaic.constants.ts`) skycells. They should see it in colour, made the same way as a full-resolution view, so the overview is worth looking at.

**Why.** Above 16 skycells the explorer shows MAST's quick-look PNGs.
- **owner:** they are "crap and can't really be properly used".
- `stpreview` stretches each one against its own 2nd–98th percentiles as an 8-bit `afmhot` image (see `packages/docs/research/reports/Roman preview image pipeline.md`), so neighbouring skycells never match.
- They cannot be recoloured by the recipe.

Our own pyramid already holds the right data at every scale; only the small levels need to reach the visitor.

## Rulings so far

- **owner:** previews come from our own pyramid levels, not from MAST quick-looks.
- **owner:** only a hand-curated list of regions is cached, so the store does not balloon. Regions are added to the list by hand.
- **owner:** the first regions are the fields NASA used for the 2026-12-07 press images.
- **owner:** histograms are slimmed for the smaller levels.
- **owner (direction, size open):** the edges file can be smaller, perhaps one per level.
- **owner:** for now a curated region gets only the preview levels (L3–L5, about 3.5 GB for the press fields). Full resolution keeps building on demand in the dev server.
- **settled by the project:** one coadd fills each skycell × filter pair, chosen by the rule the full-resolution path already uses: the longest exposure, ties broken by higher program, then higher fileSetName (`packages/data/src/utils/skycells/groupSkycells.ts`). Previews then match what full resolution draws. Example: a busy LMC F146 pair has 988 visits of 60–240 s, and the rule picks a 240 s one. Stacking stays out of scope.
- **owner:** the LMC gets only its latest visit per pair (latest `exposure_start_time`), not the longest exposure.
- **owner (on the controller's suggestion):** a region's visit rule applies in the one place that already picks a visit: `groupSkycells`, at seed time. The seed reads the region list, so the D1 `coadd` table holds the region's pick, and full resolution and previews both read it. Small and large LMC selections then draw the same visit, with no visit logic in the app. Outside curated regions the longest exposure still applies.
- **owner:** outside curated regions, a selection above 16 skycells shows the coverage outline only. The MAST quick-look previews are removed from the explorer entirely.
- **owner:** a skycell outline with no preview behind it is striped, so 'nothing to show here' reads differently from 'still loading'. *Controller's proposal:* stripe each skycell, not the whole selection, since a selection can straddle a curated region's border. Use thin diagonal hatching in a muted token colour, drawn by the same overlay as the outlines.
- **owner:** for now previews are served locally only. The dev server serves them from disk, like the levels; no bucket, no CDN. Hosting waits until there is a production story. Grill Q6 stays closed until then.
- *Controller's proposal, region list:* the list is a checked-in JSON file in `packages/data` with entries of `{ name, centre: [ra, dec], radiusDeg, visit?: 'latest' }`. Explicit skycell names are too long to curate by hand, and polygons are more than the press fields need. An npm script in `packages/data` builds L3–L5 for each region into a gitignored store beside `.data-cache/levels`. The seed reads the same file for visit rules.

## Measurements

Per coadd (one visit × skycell × filter), compressed, averaged over the 422 coadds in `.data-cache/levels`:

| Level | Size | Per coadd |
| --- | --- | --- |
| L0 | 4800 px | 24 MB |
| L1 | 2400 px | 6.2 MB |
| L2 | 1200 px | 1.6 MB |
| L3 | 600 px | 410 KB |
| L4 | 300 px | 105 KB |
| L5 | 150 px | 27 KB |
| `manifest.json` | — | 40 KB raw, 7 KB gzipped |
| `edges.f32.gz` | — | about 205 KB (float noise barely compresses) |

**The manifest.** Its bulk is the 16,384-bin histogram over [-5, 10].

**The edges file.** These are four border strips, `OVERLAP_PX` deep, binned `EDGE_BIN` (8)×. The client only reduces them to one scalar per neighbour pair: the median difference in `packages/explorer/src/utils/seams/pairOffset.ts`.

**What it costs to build any level.** A level of a coadd can only be built from its full source. MAST serves the whole ASDF file, about 50–70 MB per coadd.

**The whole inventory.** `packages/data/mast/inventory.jsonl`, crawled 2026-12-12, holds:
- 470,815 coadds
- 113,666 distinct skycell × filter pairs
- 49,868 skycells

With one coadd per pair:

| Level | Whole inventory |
| --- | --- |
| L3 | 48 GB |
| L4 | 12 GB |
| L5 | 3 GB |
| Source to build them | about 6.8 TB |

**The press fields.** Inventory coverage within 0.6° of each field centre:

| Field | Centre (RA, Dec) | Programs | Skycells | Pairs | Coadds |
| --- | --- | --- | --- | --- | --- |
| Carina (NGC 3324) | 159.3, −58.6 | 1059 | 187 | 1,496 | 1,896 |
| Galactic Centre | 266.4, −29.0 | 1054 | 227 | 1,564 | 5,591 |
| LMC | 80.9, −69.75 | 1018, 1006, 1008, 1028 | 179 | 1,411 | 115,820 |
| Abell 3128 | 52.47, −52.6 | 1061 | 116 | 580 | 580 |
| Fornax A | 50.67, −37.2 | 1060 | 127 | 508 | 508 |
| Orion | 83.82, −5.39 | 1083, 1028 | 210 | 1,050 | 2,085 |

That comes to about 6,600 pairs. At L3–L5 that is about 3.5 GB to serve, plus about 0.4 TB of MAST downloads to build it once. The full pyramid would be about 210 GB.

The press release has seven images. The seventh, Beta Carinae, is a Coronagraph Instrument test and not WFI imaging, so it has no skycells. Six fields remain.

## Controller's proposals (not yet ruled)

- **One histogram per level.**
  - **What:** each level carries its own histogram, about 1,024 bins, built from that level's pixels.
  - **Why:** L3–L5 only feed auto-stretch, and 1,024 bins over [-5, 10] still resolve 0.015. That brings the manifest under 1 KB gzipped.
- **One edges file per level.**
  - **What:** strips are binned with the level (`EDGE_BIN · 2^level` along the strip, averaged across its depth) and stored as f16, like the level chunks.
  - **Why:** a median over about 40 positions per side still gives a stable scalar offset. At L4 the file is under 1 KB, against 205 KB today.
  - **Effect:** together with the slimmer histogram, an L4 preview costs about 107 KB per coadd instead of about 285 KB.
- **The level drawn follows the screen.**
  - **What:** draw the smallest level whose pixels meet the display's device pixels per skycell. For example, 100 skycells across 2,000 px gives 200 px a cell, so L4.
  - **Why:** that is what keeps a preview cheap. Larger selections step down to L5.
- **Seam offsets are measured globally.**
  - **What:** per-pair offsets for a curated region are solved once, offline, from its edges.
  - **Why:** the press-parity research forbids per-viewport statistics, which cause seams and flicker.

## Open questions (owner)

None open. Before the plan: the `refactor-ground` pass, and a choice of approach for how the client asks for a preview level (reuse the levels route with a level cap, or a separate preview manifest).

## Non-goals

- Previews for the whole sky, at any level.
- Recreating NASA's retouching (blooming, ghosts, the "worm"). The parity report rules it out of reach.
- Changing the full-resolution path for areas of 16 skycells or fewer.

## Anti-goals

- **A second, preview-only colour path.** Previews must draw through the same recipe and GPU steps as full resolution.
- **Any statistic computed per tile or per viewport.**
- **A store that grows without someone deciding to add a region.**
