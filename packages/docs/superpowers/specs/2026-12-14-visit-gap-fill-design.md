# Visit gap fill and stacking: design

Status: **decided by the controller while the owner was away, 2026-12-14** (see Decisions). Ships in its own PR, after the preview pyramid PR lands.
- **Builds on:** the preview pyramid spec's visit rule, [`2026-12-14-preview-pyramid-design.md`](completed/2026-12-14-preview-pyramid-design.md) (Rulings: "one coadd fills each skycell × filter pair", and Design: "Seed", where `VISIT_RULES` lives).
- **Evidence:** scripts and raw arrays in the session scratchpad `gapfill/` (`visits.py`, `sample.py`, `margin.py`, `stack.py`); Orion screenshots in `orion-artifacts/`.

Owner rulings are marked **owner**. Calls the owner did not make are marked *controller's call*, each with a one-line reason.

## Intent

**Person and job.** A visitor looks at a curated field in colour. Where Roman observed a patch more than once, they should see all of it, at the depth Roman reached, with no straight-edged cuts and no salt-and-pepper grain.

**Why.** Each pair draws one visit, and in Orion, the Galactic Centre and Carina most pairs have more:
- **owner:** straight-edged "cuts" where the chosen visit has no data but another visit does. Confirmed as visit gaps.
- **owner:** heavy grain in some Orion skycells. In 083m06x39y58 F158 the chosen visit (006, the longest at 445 s) is 52% NaN inside the core: a large region holds only scattered finite clumps, about 2× as noisy as its neighbours.
- Measured on that pair: one of 006's input exposures sits 2.7 MJy/sr under the other two visits, and another sits on them within 0.06 (see Evidence). So the chosen visit is not only incomplete but internally uneven.

## Goals, non-goals, anti-goals

- **Goals:**
  - A curated pair is built from every visit its region's rule names, so footprint gaps, scattered dropouts and noise are fixed by one rule.
  - No visible level step where one visit's coverage ends and another's goes on.
  - Only pairs whose visit list changed rebuild. No `LEVEL_MANIFEST_VERSION` bump.
- **Non-goals:**
  - Stacking outside the curated regions (the dev server has no inventory: a cold coadd outside them builds alone, as today).
  - Fixing the internal steps of a pair that has only one visit (nothing overlaps it to match against).
  - The LMC's 988-epoch pairs: they keep the latest visit alone (**owner** ruling, unchanged; see Open decisions).
- **Anti-goals:**
  - A second build path for stacked pairs. A one-visit build is a stack of one.
  - Visit lists in D1 or in the explorer. The visits a pyramid was built from are the build's input, recorded in its manifest; the client never reads them.

## Evidence

- **One pixel grid per pair (default 1 holds).** The TAN WCS of 7 visits across 3 pairs and 2 programs is identical: `crval`, `crpix` and `cd` agree to every digit (083m06x39y56 F158 visits 002/003/007; 083m06x34y55 F146, programs 1028 and 1083; LMC 082m68x57y29 F213). Stacking is per-pixel, with no resampling. The build still checks it and throws when two visits differ.
- **Visits per pair** (inventory, within 0.6° of each centre):

  | Field | Pairs | Visits | Multi-visit pairs | Max | √(Σt / t_chosen) median, p90 |
  | --- | --- | --- | --- | --- | --- |
  | Orion | 1,050 | 2,085 | 723 | 6 | 1.20, 1.41 |
  | Galactic Centre | 1,564 | 5,591 | 1,347 | 15 | 1.42, 1.92 |
  | Carina | 1,488 | 1,888 | 400 | 2 | 1.00, 1.31 |
  | LMC | 1,411 | 115,820 | 1,403 | 988 | (latest rule) |
  | Fornax A, Abell 3128 | 1,093 | 1,093 | 0 | 1 | 1.00 |

- **Footprint gaps** (thumb coverage, 125 sampled multi-visit pairs): another visit fills ≥ 0.1% of the core in 22/40 Orion, 18/40 Galactic Centre and 16/30 Carina pairs. The worst Galactic Centre pair's longest visit covers 8% of the core.
- **Levels differ per input exposure, not per visit.** In 083m06x39y58 F158, `median(006 − 003)` over pixels where each visit has a single input:
  - 006's input 2 against 003's inputs 0, 1 and 2: −2.77, −2.69, −2.72 (IQR 0.08–0.14);
  - 006's input 4 against the same: +0.01, +0.09, +0.07.
  - So 003 is even within 0.08, and 006 carries a 2.7 MJy/sr step between its own inputs.
  - One offset per visit leaves that step in place, so the match is per input. The ASDF's `context` array (one bit per input, 0.4–5.6 MB compressed) says which inputs made each pixel. On 006 a pixel is NaN exactly where its context is 0.
- **The `weight` array is inverse variance** (`weight_type: ivm` in the tree). It is 0 exactly where the data is NaN, and the noise falls with it (006's lowest weight quintile: MAD 0.59; the rest 0.04–0.08). Its median scales with exposure: 11.6, 12.5 and 11.6 per second for 006, 003 and 007.
- **A trial stack** of 083m06x39y58 F158 (three visits, ivm weights, offsets per visit only): core NaN goes from 52.4% to 9.8%. High-pass noise on 006's valid pixels goes from 0.066 to 0.051 MJy/sr.
- **Blend margin.** In 083m06x39y56 F158, the donor-minus-primary residual near the primary's coverage edge is biased and noisy. Its median goes −0.068 (0–1 px), −0.016 (6–8 px), −0.005 (24–32 px), then within ±0.003 beyond 32 px. Its MAD is back to the floor by 8–12 px. The primary's own noise is 10–15% higher within 16 px of its edge.
- **Thumbs work for footprints but miss specks** (default 3 holds for footprints only):
  - `_thumb.png` (256², 62–99 KB) agrees with `_preview.png` within 1% on coverage.
  - One thumb pixel is 19.5 source pixels, so scattered NaN is invisible to it.
  - Bright nebula clipped to white reads as no data: x39y56 visit 002 is 4.0% no-data by PNG and 0.25% by its pixels.
- **Block sizes.** Science blocks run 1–100 MB compressed. The spec's 0.4 TB over 6,600 pairs is about 60 MB a visit. `weight` is the same size as the science block; `context` is 0.4–5.6 MB.

## Options

All three keep the pair's D1 row and folder on the rule's first visit (its `fileSetName`). All are priced for Orion, the Galactic Centre and Carina; Fornax A and Abell 3128 have one visit a pair, so nothing there changes.

1. **Stack every visit (recommended).** Each pair's visits are combined by an inverse-variance weighted mean, after a sky match per input exposure.
   - **Fixes:** footprint gaps, scattered NaN, noise (√(Σt/t_chosen): Orion median 1.20, Galactic Centre 1.42) and the chosen visit's own steps. One rule does it all.
   - **Reads:** science, `weight` and `context` for every visit: about 123 MB a visit.
     - Rerun on Nexus: the 2,470 multi-visit pairs, 7,932 visits, about **1.0 TB**.
     - The same pairs read about 0.15 TB today.
     - No planning download.
   - **Code:** a sky-match solve, a feathered weight, a two-pass build.
2. **Gap-only fill (the original brief).** The chosen visit is kept, and only its NaN is filled from the other visits in rule order.
   - **Fixes:** footprint gaps, and NaN specks where a donor has data.
   - **Leaves:** the chosen visit's noise and its internal steps. In x39y58 the clumps biased by −2.7 MJy/sr are 2× as noisy and would stay.
   - **Reads:**
     - planning thumbs for 7,932 visits, 0.63 GB (blind to specks; a speck-aware planner would read every `context` block instead, about 25 GB);
     - about 1,500 donors × 60 MB, 90 GB;
     - `context` blocks for the per-input match, about 12 GB.
     - In all, **about 0.1 TB**.
   - **Code:** the same sky match and feather as option 1, plus a planner and a fill-order rule.
3. **Reject a bad visit (cheap fallback).** A new `VISIT_RULES` order prefers the visit with the most covered core pixels (from `context`) over the longest exposure.
   - **Fixes:** a wrong pick such as x39y58's 006.
   - **Leaves:** gaps, noise and the new pick's own steps.
   - **Reads:** every visit's `context` block (about 25 GB) into a file the seed reads, plus a rebuild of each pair whose pick changes (60 MB each).
   - **Costs elsewhere:** `VISIT_RULES` stop being inventory-only, and the seed gains an input.

*Controller's pick: option 1.* Option 2 is a tenth of the bytes, but it keeps the grain the owner pointed at, and it needs the same sky match and feather anyway. The extra 0.9 TB stays inside us-east-1 on Nexus, where the source already lives.

## Design (option 1)

**Which visits.** `VISIT_RULES` rows become `{ order, stacks }`:
- `order` is a comparator that ranks a pair's visits, best first. The first is the pair's coadd, as today.
- `stacks: true` combines every visit; `stacks: false` uses the first alone.
- **Default rule:** `deepest` (renamed from `longestExposure`: same order, now stacked).
- **LMC:** `latest` keeps `stacks: false`.
- `groupSkycells` keeps every pair's ranked visits and returns them beside the skycells. The seed ignores them; `build-previews` builds from them.

**Two passes.** Each build is two passes over its visits. A one-visit build reads only its science block, as today.

1. **Read** (stages `source`, then `verify`).
   - For each visit: its tree, then its science, `context` and `weight` blocks.
   - Every visit must have the first visit's shape and WCS, or the build throws.
   - Then the MD5s are checked.
   - From every `SKY_MATCH_STRIDE`-th pixel some input made, the build keeps the pixel index, the value and the input combination (its context word).
   - The compressed blocks are kept in memory for pass 2. The decoded arrays die.
2. **Stack** (a new stage `stack`, between `verify` and `mask`).
   - **Solve the offsets:** `skyOffsets` solves one offset per (visit, input combination) node.
   - **Decode and weight each visit:** decode it, subtract its combination's offset (for a combination that matched nothing, the mean of its inputs' offsets), feather its weight, and add it into running `Σ w·x` and `Σ w`.
   - The stacked image is `Σ w·x / Σ w`, NaN where `Σ w` is 0.
   - Then the build runs on as today: hole pass, crop, edges, bin.

**Sky match** (`skyOffsets`).
- A node is a visit's input combination: one input alone, or several drizzled together.
  - *Builder's call, found on the trial:* the plan's single-input nodes, with a multi-input pixel taking the mean of its inputs' offsets, left an imprint of 006 on the stack of 0.54 MJy/sr over 13% of the pixels and 1.2 over 0.7%.
  - Two causes: an input never alone (006's input 1, always with input 2) took 0, and drizzle weighs each input per pixel (006's pixels of inputs 0, 2 and 4 sit 2 MJy/sr off the mean of the three inputs' offsets).
  - With one node per combination every imprint is under 0.06, bar a 0.1% class at 0.16.
- For every node pair with at least `SKY_MATCH_MIN_SAMPLES` shared samples: `d = median(x_a − x_b)`.
- A least-squares solve of `o_a − o_b = d`, weighted by the shared count, with the count-weighted sum of each connected component's offsets at 0, and each visit's combinations tied weakly (`SKY_TIE_WEIGHT`) so a component split never steps inside one visit. The build logs the component count. A combination that matches nothing takes the mean of its inputs' offsets: a single-input node's where one matched, else its visit's sample-weighted mean (0 when nothing of the visit matched); a pixel of no input takes that mean too.
- *Controller's call:* zero-sum, not anchored on the first visit. In x39y58 the first visit is the outlier.
- The client's seam offsets (`pairOffset`) still level the pair against its neighbours.

**Feathered weight** (`featherWeights`), the owner's "margin around the gap, blended nicely".
- A **gap** pixel is a NaN pixel whose 4-connected NaN component has more than `SMALL_HOLE_MAX_PX` (6) pixels, edge-joined or not. This is the hole pass's own dropout line.
- A visit's weight is 0 at its NaN pixels.
- At a pixel within `BLEND_MARGIN_PX` of its nearest gap pixel, the weight is multiplied by `smoothstep(d / BLEND_MARGIN_PX)`, with `smoothstep(t) = t²(3 − 2t)` and `d` the Euclidean distance.
- So a visit fades out over 32 px towards its own gaps, and the visits that cover the gap take over across the band.
- Where no other visit has data, the weights normalise and the pixel keeps its one visit's value: the band changes nothing there.
- A speck of 6 px or fewer gets no feather: the other visits fill that one pixel, and the noise change is invisible.
- **`BLEND_MARGIN_PX` = 32**, from the margin measurement above (the residual is flat beyond 32 px). It is 4 px at L3 and 1 px at L5.

**Order against the hole pass, the mask and the gutter.**
- **Before the hole pass.** The stack runs before it, so real data beats interpolation.
  - No pixel is +Infinity or SAT-masked yet, so there is nothing of either to blend into.
  - A core that is NaN in every visit stays NaN, and the hole pass classifies it as today (SAT, filled, or +Infinity).
- **A core one visit has.** A core NaN in the long visit but finite in a shorter one takes the shorter visit's values and gets no SAT bit.
  - *Controller's call:* real data over a fill.
  - The alternative blanks every visit's saturated islands before stacking: an `enclosedIslands` flood per visit (about 1–2 s each) to throw real core data away.
- **Mask: no new bit (default 5 holds).** Under option 1 no pixel is "donor-filled": every pixel is a weighted mean.
  - A `MASK_STACKED` bit would cost nothing on disk (the u8 has room), but nothing reads the masks yet.
- **Gutter:** the stack runs on the full 5,000² source before `cropCore` and `cutEdges`. Chunk gutters, the edges strips, the histogram and σ all see the stacked image, and nothing is done per chunk.

**Identity: only changed pairs rebuild (default 4 holds).**
- **The manifest:** `LevelManifest.visits: string[]` holds the file sets the pyramid was built from, in rule order. The first is `coadd.fileSetName`.
- **Older manifests:** the store reads a manifest without the field as `[coadd.fileSetName]`. So the v6/v7 sets already built, and every one-visit pair, need no rebuild. The field is not in `LEVEL_BUILD_FIELDS`, so no version bump is needed.
- **The write rule:** `write` keeps the set already there only when it holds the write's finest level **and** was built from the same visits (`sameVisits`, compared as sets).
  - So a stacked preview replaces a one-visit full set.
  - A full build over a stacked preview, from the same visits, replaces it as today.
- **`build-previews` skips a pair** only when its set holds L3 and its manifest's visits equal the pair's planned visits. A later crawl that adds a visit rebuilds that pair without anyone asking.
- **The dev server** builds a coadd from the visits its current manifest names, else alone. So a small selection inside a region zooms to a full-resolution pyramid of the same stack.
- **The seed:** unchanged. `has_preview` is still "this coadd's L3 sits in the store".

**Memory.**
- Pass 1 keeps each visit's compressed blocks, about 123 MB a visit: about 0.5 GB for an Orion pair (3–4 visits), and up to 1.8 GB for the Galactic Centre's 15-visit pairs.
- Pass 2 holds about 0.65 GB a build: two f32 accumulators (200 MB), one visit's decoded data, weight and context (300 MB), and `featherWeights`' squared distances (100 MB), gap mask (25 MB) and run labels.
- *Controller's call:* keep the bytes rather than re-read them. The re-read costs another ~63 MB a visit of network; on a dev machine that is the scarcer of the two.
- **The visit budget (`VISIT_BUDGET` = 24).** A build costs one slot a visit, from a budget shared by every running build, in `build-previews` and in the dev server's builds alike (`createLimiter` with costs).
  - Derivation: 24 visits × 123 MB ≈ 3 GB of pass-1 bytes, plus BUILD_LIMIT (3) × 0.65 GB ≈ 2 GB of pass 2: about 5 GB at peak.
  - Without it, three 15-visit Galactic Centre pairs at once hold 45 × 123 MB ≈ 5.5 GB, plus 2 GB: about 7.5 GB.
  - A pair of more than 24 visits runs alone. First come, first served: a waiting costly build holds back the cheap ones behind it, so it is never starved.

**Cost of the rerun.**
- 2,470 pairs, about 1.0 TB read on Nexus. At the local 125 MB/s cap (24 parts) that is about 2.2 h of transfer.
- The output stays about 0.5 MB a pair at L3–L5.
- The all-regions v7 run now under way is not wasted: its one-visit pairs (Fornax A, Abell 3128, the 1,632 one-visit pairs of Orion, the Galactic Centre and Carina, and the whole LMC) are skipped by the identity rule.

## Ground preparation

The from-scratch shape: a pair is an ordered list of visits, the build reads a list, and the manifest names its inputs. What the code forces today (all in `packages/data/`):

| Joint | Today | Verdict |
| --- | --- | --- |
| `VisitRule` | a boolean "beats", so it can pick a winner but not rank | **bolt-on:** becomes a comparator (prep 1) |
| `groupSkycells` | keeps only the winning row per pair (`best` map) | **bolt-on:** keeps the ranked rows (prep 1) |
| `buildCoaddLevels` / `readSource` | one `SourceBlock`, read and decoded inline | **bolt-on:** the per-visit read moves to `readVisit` (prep 2) |
| `parseAsdfTree` / `AsdfTree` | finds the science block only | grows: `weight`, `context` and the context planes (feature) |
| `LevelManifest`, `LevelStore.write` | no record of inputs; the guard compares levels only | **bolt-on:** `visits` and the guard (prep 3) |
| D1 `coadd`, `SkycellFilter`, `CoaddRef` | one file set per pair | **fits:** the first visit stays the pair's key, and visit lists never reach D1 or the client |
| `BUILD_STAGES` | five stages | grows: `stack` (feature) |

1. **The visit rule ranks.**
   - **Change:** `VisitRule` becomes a comparator (`VisitOrder`). `groupSkycells` sorts each pair's rows and builds `SkycellFilter` from the first.
   - **Behaviour:** none.
2. **The per-visit read is its own function.**
   - **Change:** `readVisit(coadd, reader, logger, report)` gives the verified, decoded science image and its tree. `buildCoaddLevels` calls it.
   - **Behaviour:** none. It moves out of `devServer/levels/` (full) into a new `devServer/visits/`.
3. **Manifests name their visits.**
   - **Change:** `LevelManifest.visits`; the store reads its absence as `[coadd.fileSetName]`; `write`'s guard adds `sameVisits`.
   - **Behaviour:** none while every list is one visit.

**Growth, in one line:** `VISIT_RULES` rows `{ order, stacks }` · `GroupedSkycells.visits` · `parseAsdfTree`'s weight and context · `skyOffsets`, `featherWeights`, `stackVisits` · the `stack` stage · the dev server reading `manifest.visits` · `build-previews`' identity skip.

## Decisions

*Controller's calls*, made 2026-12-14 while the owner was away, each the pick below. Owner requirements they serve: "take a little margin around the gap and blend them nicely with the other runs" (the 32 px smoothstep feather), and "we're creating art here": the eye decides, metrics only flag defects.

1. **Stack** every visit of a pair, not gap-only fill: one rule fixes gaps, specks, grain and the chosen visit's own steps.
2. **Weights** are the pipeline's inverse-variance `weight` array: it is what the pipeline drizzled with, and it sees 006's junk clumps.
3. **The LMC** stays latest-visit only: the owner's ruling stands.
4. **Downloaded bytes stay in memory** between the two build passes: the network is scarcer than memory, and the sources are never written to disk.

## Open decisions (as put to the owner)

1. **Approach:**
   - stack (1.0 TB, fixes all four symptoms; *pick*);
   - gap-only fill (0.1 TB, leaves grain and steps);
   - reject rule (25 GB plus changed picks, fixes the pick only).
2. **Weights:**
   - the `weight` array (ivm, +60 MB a visit; *pick*: it is what the pipeline itself drizzled with, and it sees 006's junk clumps);
   - `context` input count × exposure (+0 MB beyond `context`, but blind to per-pixel noise: 006's one-input pixels hold both its good and its junk regions).
3. **LMC:**
   - keep the latest visit alone (0 extra; *pick*: the owner's ruling);
   - stack the 8 latest epochs (about 1.0 TB more; fills the latest visit's median 52% of fillable core, and mixes epochs).
4. **Pass 2's bytes:** kept in memory (up to 1.8 GB a Galactic Centre build; *pick*) or read again (+63 MB a visit).

## Left out

- Stacking outside the curated regions.
- A combination with too few shared samples to match (fewer than `SKY_MATCH_MIN_SAMPLES` at the stride) takes the mean of its inputs' offsets, which drizzle weights can put off by up to ~1 MJy/sr. On x39y58 that is 0.1% of the pixels.
- A client view of which visits a pair used.
- Re-sky-matching single-visit pairs.

## Left to the builder

- How `featherWeights` measures distance within the margin: an exact EDT, or a two-pass chamfer within 1 px.
- How the gap components are labelled (an extension of `enclosedIslands`' flood, or its own).
