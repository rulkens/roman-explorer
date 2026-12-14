# Colour, the proper way: design

Status: **draft for commit, 2026-12-14.** The owner handed the design to the controller, so there is no sign-off checkpoint. Every choice the owner did not make is listed under "Calls made", each with a one-line reason.
- **Target path when committed:** `packages/docs/superpowers/specs/2026-12-14-colour-proper-way-design.md`.
- **Branch:** its own branch off main once `feat/preview-pyramid` has landed. It needs the preview pyramid's mask files for the star task and its `EDGE_BIN` 40 edges for the background fit.
- **Packaging:** one PR. Prep commits come first, then core colour, background, look, stars and bench as their own task groups.
- **Plan:** `packages/docs/superpowers/plans/2026-12-14-colour-proper-way.md`.
- **Simplicity pass (2026-12-14):** entanglement-radar and leanness run over this spec. Fixes folded in: C9, C11, C12, C14 changed, C15, C16 and C17 (coverage-aware colour, from the Orion browser check) added, the bench trimmed, four touchpoints the draft missed (folder budget, the filter chart's no-hue band, the resolve's luminance-alone branch, the streaming saga's second local-contrast reader).

Owner rulings are marked **owner**. The controller's choices are marked *call* and are collected under "Calls made".

## Intent

**Person and job.** As a visitor looking at a Roman field, I need its colour to read as a finished image: true colour, no grain, no cast, white star cores, and a few controls I can understand. That way it looks like NASA's release and I can make my own version.

**We are making art (owner).** The press bench and its metrics guide the work and catch defects: casts, gradients, grain, posterised halos, colour lost around stars. They are not a target to average toward NASA's image. Every colour task is accepted on a by-eye before/after per preset as well, judged as an image: mood, depth, colour harmony, how stars and dust read. The look controls leave room for intent; they do not converge on one "correct" render.

**Why.** Five things are wrong today. Each one has evidence.
1. **Luminance wrecks the hues.** The luminance filter is taken out of the hue spread (`layerColours` and `layerGroups` get a `luminance` argument). With 3 mixed filters, picking one as luminance leaves a blue and red pair, which draws **magenta**. With 1 or 2 mixed filters the image draws **grey**. Evidence: `scratchpad/lum/AB.png` (F106/F129/F158, luminance F129 → magenta) and `F0F.png` (F106/F129: magenta with luminance off, grey with it on).
2. **Two filters draw magenta.** `balanceWeights` leaves a channel at 0 when no group feeds it, and its comment admits it: "a blue + red pair gives magenta-white".
3. **Grain.** Brightness is the Rec. 709 luma of the composite, which is 72 % its green group, so the noise is mostly one filter's noise. Chroma noise is drawn at full resolution. The owner sees heavy grain in Orion.
4. **Cast.** Fornax A has a large-scale colour gradient. The background step removes one constant per coadd (seam offsets) and nothing larger than that.
5. **Hard to tune.** A look is about 30 low-level numbers spread over 12 steps. The owner wants a few macro controls that are "easy and intuitive".

## Goals, non-goals, anti-goals

- **Goals:**
  - True LRGB. Every mixed filter keeps its hue. Luminance replaces the brightness and keeps the chroma.
  - A proper bicolour: with 2 spread filters, short is blue, long is red, and the missing green is synthesised.
  - Chroma noise reduction. Brightness comes from the best-SNR signal. Chroma is carried at lower resolution and fades where the colour SNR is low.
  - Background gradient removal per filter, over the whole mosaic, with no step at skycell borders.
  - A look row of six macro controls that trim the low-level fields. The low-level fields stay reachable.
  - Saturated cores draw white, with their colour coming from the halo.
  - A press bench in the repo that measures a render against NASA's image per region, as a guide and a defect detector.
  - Before/after for every preset, judged by eye as an image.
- **Non-goals:**
  - Any change to Prepare, or any cache rebuild. Everything runs on the GPU or in client-side measurement. The one data-side change is serving the preview pyramid's existing mask files (star task).
  - Deconvolution, star removal, ML denoisers (the research report rules them out for drizzled L3 coadds).
  - Cross-filter dropout repair (research item, needs every filter in memory at Prepare).
  - The σ-grid or err/weight confidence texture for the chroma fade (see Calls made, C7).
- **Anti-goals:**
  - A second colour path for any mode.
  - A statistic computed per tile or per viewport. Planes, σ and anchors stay per filter and mosaic, so nothing steps at a border or flickers on zoom.
  - Macros as a second home for a low-level value (see Calls made, C11).
  - Tuning a preset to minimise its distance to NASA's image. The bench flags defects; the eye decides.
  - `'luminance'` as a colour-group value, or any other per-kind branch the luminance needs.

## Rulings

- **owner:** "implement it the proper way". Luminance as true LRGB: every mixed filter stays in the hue spread, and luminance replaces brightness while keeping chroma.
- **owner:** with 2 filters, Spread hues gives a proper bicolour: short → blue, long → red, with a synthesised middle green.
- **owner (DuJ5, delegated to the controller):** a luminance filter that is not mixed is **substituted** by the widest mixed filter, never by the only hued filter. The not-in-mix tip changes in the same commit.
  - With every mixed filter keeping its hue, "never the only hued filter" holds by construction: no filter loses its hue by being luminance.
- **owner:** chroma noise reduction belongs to this work. Brightness from the summed mixed filters has the best SNR. Chroma is smoothed at a lower resolution.
- **owner (BSDQ):** the research additions go into this work. The render items are:
  - **1, +Infinity draws white.** Today a +Infinity tap reads as the stretch's white *for its own filter* (`sampleFinite`, `accumulate.wgsl:32`), so a core saturated in one filter draws in that filter's hue. The pixel-white rule lands in the star task.
  - **3, chroma fade by colour SNR.** Part of chroma denoise.
  - **4, per-filter least-squares offsets.** Already shipped: `seamOffsets` → `solveOffsets` solves per filter and per connected group, and the result reaches the GPU as `Layer.tileOffset`. Nothing new; the plane fit (Background) extends the same measurement.
  - Items 2 and 5 are build-side and ship with the preview pyramid.
- **owner:** GPU-side only. ADR 0002 gets a note. Before/after per preset.
- **owner (scope, 2026-12-14):**
  - Remove Fornax A's global colour gradient with a per-filter background model, sources masked, per mosaic so seams don't step, using the per-level σ and sky the pipeline already has.
  - Add macro controls for authoring looks (brightness, contrast, colour intensity, background darkness, star softness, dust/nebula emphasis), mapped onto the low-level fields, with those fields still reachable.
  - Add a quality bench against NASA press images, with per-region measures, not averages.
  - Saturated cores draw white with colour from the halo, matched to NASA's star rendering.
  - Split the work into prep, core colour, background, macros and bench; stars and the bench come last.

## Calls made

- **C1. Luminance is a per-layer weight, not a group.** `LayerParams.group` loses `'luminance'`. The luminance filter draws once, in its own colour group's pass, and the same draw also adds into the luminance target.
  - **Why:** the `'luminance'` variant is the special case behind the magenta bug, and it forces a separate draw pass, a `continue` in the anchor pass and the `LUMINANCE_GROUP_CODE` sentinel.
- **C2. New luminance source "All mixed filters"** (`filter: 'mix'`) is the registry default. Its weights are inverse-variance (C15).
  - **Why:** best SNR. Level-0 σ, so the luminance does not change make-up at a level swap. It never needs substitution.
- **C3. Bicolour is one rule in `balanceWeights`:** a channel no group feeds is synthesised as the mean of the fed channels, per group, before normalising. It applies to explicit picks too (a Blue + Red pair gets green).
  - **Why:** "a flat spectrum reads white" is that function's stated job, and the unfed channel was its one exception. A rule special to Spread hues would be a second branch on the colour mode.
- **C4. "Widest" is the bandwidth `maxUm − minUm` from `IMAGING_FILTERS`.** F146 (1.07 µm) is the widest, then F158 (0.39), F213 (0.35), F129 (0.32). No two imaging filters tie, so there is no tiebreak rule (the draft's "a tie goes to the longer band" had no case).
- **C5. Chroma smoothing is a ratio of blurs in display-linear light:** `c_out = Y(c) · blur(c) / blur(Y(c))`. The blur is a coverage-weighted Gaussian, at half resolution or coarser.
  - **Why:** luma is preserved exactly (Y is linear), so local contrast's base view and the tone step see the same brightness. Weighting by Y makes the bright pixels set a neighbourhood's colour, which is LRGB's own rule.
- **C6. The chroma radius is in arcseconds,** like local contrast's.
  - **Why:** the research's rule is "arcsecond radii and global parameters": the look stays put at every zoom, and when zoomed out the blur goes below a pixel where the binned noise is already low.
- **C7. The chroma fade uses the global per-filter σ already on the GPU** (`fadeSigma`, the drawn level's pooled σ), with SNR taken from the weakest group.
  - **Why:** per-coadd σ grids would put a saturation step at skycell borders, which breaks the "same on both sides of every boundary" rule that `fadeSigma` exists for. A seam-continuous per-pixel σ (err/weight bake) is a Prepare follow-up.
- **C8. NASA's F146 presets keep F146 as luminance and give it an explicit green** (`[0, 1, 0]`). In Abell 3128 that joins F106's green group; in Fornax A it joins F158's.
  - **Why:** the ruling keeps every mixed filter hued, and green is F146's place by wavelength (0.93–2.0 µm). An explicit colour stops it taking an index-dependent spread hue.
- **C9. The background model is a robust plane per filter.**
  - **Fit:** in the scene's tangent plane, from the edges strips already on the client, after the seam offsets. Samples start below the filter's pooled p50 + 3σ (level-0 σ). Outliers are clipped asymmetrically (+2.5 / −4 MAD, sources add light).
  - **Gauge:** zero median over the samples, so the pooled sky stays where normalise put it.
  - **Recipe:** opt-in, its own optional step `gradient` ("Flatten gradient") with no params: the step's on/off is the switch.
  - **Why a plane:** it cannot eat compact structure. A quadratic waits for the bench to show a residual.
  - **Why from the edges:** they are measured, offset-corrected and spread over the whole mosaic, at zero new fetch.
  - **Why opt-in:** real emission gradients (the Galactic Centre's extinction) must stay.
  - **Why its own step (radar):** the draft's `background.gradient: boolean` braided seam matching with gradient flattening (no gradient without the seam step) and needed a boolean field type the editor does not have. Seams and planes vary independently, and an optional step already has a switch.
- **C10. The background removal runs in render, not in Prepare.**
  - **Why:** Prepare is per coadd and cannot see the mosaic. Changing it costs a ~27 GB rebuild. A per-mosaic fit is a measurement, like the seam offsets.
- **C11. Macros are relative trims in a new required step `look`, neutral at 0.** They are applied in the pixel path only, as the last fold of `mosaicDisplay` over the display row it built, never in `drawnRecipe`.
  - **Why:** a preset's tuned fields stay its character, and a visitor's trims stay separate and reset to 0. The step editor shows stored fields, so a trim applied in `drawnRecipe` would be written back into a field on the next edit and count twice.
  - **Why over the display row (radar):** there, a step that is off is already its identity (`TONE_IDENTITY`, `SATURATION_IDENTITY`, `LOCAL_CONTRAST_IDENTITY`). The draft folded over the recipe and needed "a row whose step is off draws it on with identity values"; that special case is gone.
- **C12. The chroma controls are one optional step, `chroma` ("Colour noise"),** with `radius` (″) and `fade` (σ, 0 = off). It is inert under a colour map. Off, it draws `CHROMA_IDENTITY` (radius 0, fade 0).
  - **Why:** one concept for a person, one row. Under a colour map, colour comes from a brightness lookup, so there is nothing to smooth.
  - **Why an identity, not a flag (radar):** radius 0 gives a chroma frame of σ 0, the blur's own identity. The frame loop runs the chroma passes and the output recombines only when σ > 0, the same test local contrast uses. The draft's `chromaOn` display word was a second home for that fact.
- **C13. The bench lives in the repo** as `tools/pressBench/`: TypeScript drives the render (like `seamCheck`), Python does the registration and metrics.
  - **Why the repo:** the coordinator's lean; it keeps paying off.
  - **Why Python:** scipy and scikit-image have no TypeScript equal. The scratch Orion experiment (star ICP) proved the method.
  - Reference images are gitignored and downloaded by URL and sha256.
  - **Trimmed (leanness):** one AVM reader (the TS driver; Python starts registration from the identity, so no pyavm), no 2-landmark fallback (a field without AVM carries a hand-set view), no hand-drawn mask override, no `--preset` flag, no SSIM (detail per scale already covers local and global structure). Each can come back when a field needs it.
  - **A guide, not a target (owner, "we're creating art here"):** the metrics flag defects and drift; they never replace the by-eye judgement of a preset.
- **C14. Saturated means the mask's SAT bit or a +Infinity tap,** whichever filter. The core draws display white once it already nears white, and gives no chroma to the blur, so its neighbours keep the halo's colour.
  - **Why:** the preview pyramid fills most cores by pull-push, so +Infinity alone misses them. The SAT bit is the record of saturation.
  - **One site (radar):** the white mix runs once, in the output pass after the chroma recombine (the identity while chroma is off). The draft mixed in the resolve and again in the output, because the recombine replaced the resolve's chroma: one rule in two passes.
- **C15. Luminance weights are one rule over a set:** w_f ∝ (spread_f / σ₀_f)² / gain_f, normalised to mean 1 over the set. A named filter is a set of one (weight 1); `'mix'` is every mixed filter. A filter without σ₀ takes weight 1.
  - **Why:** the luminance target sums n, so the weight is on n's noise, not on σ in MJy/sr (the draft's units). Gain scales a sample's signal and noise alike, so the SNR-optimal weight on the gained n is the ungained inverse variance over the gain: the artistic gain changes no filter's share of the signal (review, 2026-12-14: the first cut counted gain twice, so a lowered gain took over the luminance). One rule, so `'mix'` and a named filter are not two branches.
- **C16. The streaming saga reads local contrast from the display row** (`selectMosaicDisplay(state, mix).localContrast`). `selectLocalContrast` is deleted.
  - **Why (radar):** the base view is drawn when the overlay's display row says so and fetched when `selectLocalContrast` (the stored recipe) says so. They agree today only because both call `localContrastOf`. The look's nebula trim would split them, leaving the base view drawn with nothing fetched.
- **C17. Coverage-aware colour: where a pixel lacks some colour groups, its brightness stays its own and its hue comes from its neighbourhood.** Always on, no recipe field.
  - **The defect (Orion browser check, `scratchpad/task13/orion-4-settled.png`):** at skycell edges only one or two filters' footprints reach, so the resolve's ÷ `sum.a` renormalises the colour over the groups present and the hue jumps to theirs: tan, navy and peach slivers, and cells with no blue filter draw dark red. C3 is the per-area rule; this is per pixel. Visit stacking (its own PR) shrinks the slivers but does not remove them.
  - **Coverage** is `sum.a`: balanced weights make every channel sum to 1 over the groups, so Σ mean(weight) = 1 and `sum.a` is the share of the mix's colour weight with data at the pixel. The resolve writes it as the display target's alpha (was 1).
  - **Confidence** w = smoothstep(`COVERAGE_LOW`, `COVERAGE_FULL`, coverage) × (1 − min(sat, 1)) (sat from the Stars task, 0 before). Every chroma blur tap is weighted by it, so a sliver or a core never tints its neighbours.
  - **Fill:** a second pair of chroma passes at `COVERAGE_FILL_ARCSEC` (20″), through the same `chromaFrame`, `blurPasses` and `chroma.wgsl`: the neighbourhood's hue from its confident pixels. In the output, the pixel's chroma is `mix(fill, own, w)`, own being the colour-noise blur's (or the pixel's own while that step is off); where the fill found no confident pixel within reach it is neutral. Luma stays the pixel's own.
  - **Feather:** the fill beside a footprint edge is the full side's own colour, so the hue is continuous across the edge and a sliver stops reading as a shard. Its luma step (fewer filters' signal) remains, by the owner's "keep the brightness from what's present".
  - **Under a colour map** every filter has one colour, so one group, so coverage is 1 wherever there is data: the identity, no branch.
  - **Price against masking to the filters' intersection** (discard where `sum.a` < 1): about 5 lines and no frame cost, but it deletes data. Every sliver becomes a hole onto Aladin, a cell missing one filter vanishes whole (Orion's top right), and a mix with one small-footprint filter shrinks the mosaic to it. Rejected. Per-pixel channel renormalisation (C3 per pixel, one more target) was also priced: it tames the saturation but the hue still steps at the edge. Rejected; it can layer on later if the fill leaves a cast.
  - **Cost:** four passes (the f × f box across and down, then the blur across and down) into a target of about W / f with f ≈ σ_s / 2 (≈ 180 × 105 at fov 0.5°), one more sample in the output. Measured within the frame's noise at fov 0.5° and 0.05° (see Costs). The fractional alpha also weights local contrast's base by coverage (its normalised convolution already reads alpha as a weight): a sliver's luma counts for less in its neighbours' base, which is benign.

## Approaches

1. **Per-layer luminance weight + chroma as a post-resolve ratio of blurs + plane per filter from the edges + look as trims (chosen).** Every piece lands at an existing seam: Layer record slots, an accumulate attachment, the blur kernel, the measure saga, the step registry.
2. **Luminance keeps its own pass, and the luminance filter is drawn twice** (once hued, once as luminance).
   - **Rejected:** it doubles that filter's draws and keeps the `'luminance'` group variant and its sentinel. The ideal diff deletes them.
3. **Chroma denoise in OKLab ab at full resolution, with a median filter.**
   - **Rejected:** a median over a neighbourhood costs O(r²) loads, ab blur does not preserve linear luma exactly, and full resolution costs four times the half-resolution passes for colour nobody resolves.
4. **Background surface fitted in Prepare per coadd** (GraXpert per skycell).
   - **Rejected:** per-coadd surfaces step at borders (the anti-goal), and it is a rebuild.
5. **Absolute macros that rewrite fields** (a slider sets gain to a value).
   - **Rejected:** the field and the macro become two homes for one value, and moving a field leaves the slider stale.
6. **Mask colour to the mixed filters' intersection** in place of the coverage fill (C17).
   - **Rejected:** it deletes data and turns each sliver into a hole.

## Design (post-refactor)

The frame after this work. Changes are marked **new** or **changed**.

1. Anchor pass (balance on): **changed**. Each Anchor record carries a `luminance` weight. It is the same accumulation the main path does, with no luminance group.
2. Clear the composite pair, the luminance target and the **new** weakest-SNR target (cleared to `CHROMA_SNR_CAP`).
3. For each colour group:
   - **accumulate** into the members target **and** the luminance target. The second attachment is **new** and uses load, not clear.
   - **composite** into the pair **and** the weakest-SNR target (**new**, blend `min`).
4. **resolve** → display target: resolveColour (luminance replacement as today), balance, **chroma fade (new)**, gain; alpha **changed** from 1 to the colour coverage (C17).
5. Base-view blur (local contrast), as today.
6. **Chroma passes (new):** across and down on the main view's display target, into half-resolution or coarser targets, only while the chroma frame's σ > 0. **Fill passes (new, C17):** the same at `COVERAGE_FILL_ARCSEC`, every frame. Both weight their taps by the confidence.
7. **output:** **chroma recombine with the coverage fill (new)**, **white cores (new, Stars)**, local contrast, finish, sRGB.

The separate luminance accumulate pass is **gone**: `DrawPlan.luminance`, `FramePasses.luminanceCount` and the `sumInto(frame.luminance, …)` tail of `encodeFrame` are deleted.

Luminance can no longer land where colour did not (every luminance filter is hued and drawn in its group), so `resolveColour`'s "luminance alone draws grey" branch and the resolve's `!lumLanded` early-out guard are deleted too.

### Core colour

**Hues.** `layerColours(colour, mix)` and `layerGroups(colours, mix)` lose their `luminance` argument. Every mixed filter takes its entry colour or its spread hue, and groups by exact colour as today.
- The filter chart's no-hue band for the luminance filter goes with it: `FilterChart`'s `luminance` prop, `FilterBand`'s "luminance filter" case (a colour map is then its only no-hue case), and `luminanceFilter` (whose callers were `selectAreaColours`, `FilterChartContainer` and `mosaicDisplay`).

**Channel synthesis (C3).** In `balanceWeights`, after linearising:
- a component no group feeds gets, in each group, the mean of that group's fed components;
- then every component is normalised to sum 1 across groups.

Two spread filters (blue, red) give short = (0, ½, 1) and long = (1, ½, 0) in linear light, which is the classic bicolour with G = (B + R)/2. One fed channel gives grey, which is right for one hue. Three or more spread filters are unchanged.

**Luminance.**
- `LayerParams` loses `group: 'luminance'` and gains `luminance: number`, the layer's weight in the luminance target (0 = none).
- `mosaicDisplay` sets it from the drawn luminance step through the pure `luminanceWeights(step, layers)` (C15):
  - the set is `[filter]` for a named filter, every mixed filter for `'mix'`, nothing while the step is off;
  - a member's weight is (σ₀ · gain / spread)⁻², normalised to mean 1 over the set (a set of one weighs 1); a member without σ₀ weighs 1; a layer outside the set weighs 0.
- `MosaicDisplay.luminance` (the amount) is unchanged; its doc drops "or its filter is not mixed".

**Substitution (DuJ5).**
- `drawnRecipe`'s existing luminance branch changes from "draws off" to "draws with `filter` = `widestFilter(areaMix)`" when the named filter is not mixed. `'mix'` never substitutes.
- `widestFilter` is a pure util over `IMAGING_FILTERS` (C4).
- `LUMINANCE_STEP.fields[0].unlistedNote` names the stand-in, e.g. "F146 isn't in this area's mix; F158 stands in". To name it, `unlistedNote` takes the mixed filters as a second argument; `StepFields` binds them, as it already filters `mixedOnly` options.
- `mixedOnly` hides the filter options outside the area mix; an option that names no filter (`'mix'`, "All mixed filters") is always listed.

**Luminance target (changed contract).** rgba16float, written by accumulate as a second attachment in every group pass:
- r Σ w·n
- g Σ w
- b Σ w·softness
- a Σ saturation weight (written from the Stars task on; 0 before it)

`lumLanded` and the luminance replacement in `resolveColour` read it as today.

**Chroma fade (research 3, C7).**
- **Accumulate:** each sample adds its colour SNR to the members target's free `a`: `snr = clamp(normalisedSample(v, sky, spread, 1) / fadeSigma, −cap, cap)`. Without σ it adds `cap`.
- **Composite:** writes the group's mean SNR (`a / g`) into the weakest-SNR target (r16float, blend `min`, cleared to `cap`).
- **Resolve:** after balance, `c = mix(vec3(Y(c)), c, smoothstep(0, display.chromaFade, weakest))`. Luma is preserved. `chromaFade` 0 is the identity, by a `select` (WGSL's `smoothstep` is undefined at edge0 = edge1).
- **Order:** balance first, so a desaturated sky is neutral rather than re-tinted by balance's per-channel slope.

**Balance.** Each channel runs piecewise linear through (0, 0), (s, Y(s)) and (w, Y(w)), so black stays black and a sky the Background trim puts below black takes no cast.

**Chroma smoothing (C5, C6).**
- **Chroma frame (pure util `chromaFrame(view, radiusArcsec)`):**
  - σ_s = the radius in screen device px.
  - factor f = max(2, ⌈σ_s / CHROMA_SIGMA_MAX_PX⌉).
  - target size ⌈screen / f⌉, σ_c = σ_s / f ≤ `CHROMA_SIGMA_MAX_PX` (2), so a pass takes at most 13 taps.
  - The row is a `BlurFrame` (prep 1): uvScale, uvOffset, sigmaPx, the layout local contrast's row already has.
- **Box passes (`chroma.wgsl`):** each coarse texel is the mean of `w · (rgb, Y(rgb))` over the f × f block of display-target texels it spans, w the confidence (C17); a no-data texel has w 0, and the mean is the magnitude the output's `B.a > LUMA_MIN` reads. The weight is per texel, so the sum separates: box-across means f texels of a row into a ⌈W/f⌉ × H strip, box-down f strip texels into the coarse target, and no fragment loops more than f.
  - A bilinear sample at the coarse texel's centre (the first cut) reads only 4 of the f² texels: smooth only if the data were magnified f/2×, which it is not, so chroma came out 3–4× noisier than its radius and shimmered on pan (worse in the fill, f = 27 at fov 0.4°). Averaging inside the across tap instead re-read each block for all 13 taps (about 45 ms a frame in the fill), and one f² loop per fragment grew as 1 / fov² (60 ms for the fill at fov 0.1°, a lost command buffer at 0.02°).
- **Across and down passes:** the shared generic blur (prep 1) over the box target with the pass-through tap (`texelTap.wgsl`): box-down → result, across → a second texture, down → result, so the pair keeps two coarse targets beside the strip.
- **Output:** while the chroma row's σ > 0, `B = sample(chroma, pos · uvScale)`; where `B.a > LUMA_MIN`, the pixel's own chroma is `B.rgb / B.a`, else `c / Y(c)`. C17's fill mixes in by confidence, then `c = Y(c) · chroma`; then local contrast and finish as today.
  - The base view runs no chroma passes: its luma is unchanged by construction.
- **Off:** `MosaicDisplay.chroma` is `CHROMA_IDENTITY` (radius 0, fade 0); `chromaFrame(view, 0)` has σ 0, so the frame loop skips the passes and the output skips the recombine (C12).
- Under a colour map, `COLOUR_MAP_DRAWS` gains `chroma: { enabled: false }`, and `COLOUR_MAP_HINT` names Colour noise among the steps it turns off.

**Recipe fields (additive, `version` stays 2).**

```ts
// packages/shared/src/@types/processingRecipe/steps/colour/LuminanceStep.ts
export type LuminanceStep = { kind: 'luminance'; filter: FilterId | 'mix'; amount: number };

// packages/shared/src/@types/processingRecipe/steps/colour/ChromaStep.ts (new)
/** Colour noise: chroma blurred by a Gaussian of `radius` arcsec at a reduced resolution, and faded to grey where
 * the weakest group's SNR is under `fade` σ (0 = no fade). Absent is the identity. */
export type ChromaStep = { kind: 'chroma'; radius: number; fade: number };
```

`STEP_REGISTRY` gains `chroma` after `luminance` (optional, defaults `{ radius: 1.5, fade: 0 }`: Task 12's by-eye pass; a fade above 0 greys real dust, see the plan). `LUMINANCE_STEP.defaults.filter` becomes `'mix'`. (The `steps/` subfolders come from the folder-room prep.)

### Background removal (research "gradient", C9, C10)

**Where.** Measure, then render: the same split as the seam offsets. Not Prepare (C10).

**Fit (pure util `backgroundPlanes(manifests, edges, offsets, stats) → Record<FilterId, BackgroundPlane>`).**
- It is called in `measureBatchSaga` beside `seamOffsets`, whenever either input changes.
- **Samples:** each edges bin of each coadd (strips cut from the full array, binned at `EDGE_BIN`), minus that coadd's seam offset, placed at its sky position through the manifest's `wcs` and projected into the tangent plane about the scene's mean direction.
- **Source mask:** the start set is the bins under the filter's pooled p50 + 3 σ₀, where σ₀ is the level-0 pooled σ (the "per-level σ and sky the pipeline already has").
- **Robust fit:** 3 rounds of least squares v = c₀ + a·ξ + b·η. Each round drops residuals above +2.5 or below −4 MAD.
- **Gauge:** c₀ is set so the plane has zero median over the kept samples.
- **When:** whenever the manifests or the edges change, from the pools and offsets recomputed from the run's records (pure, no copy of the store's values).
- **No plane:** under 3 non-collinear kept samples, the filter gets none.
- **Why the plane is seamless:** it is one continuous surface, so it cancels in every pair difference. That means the offsets solve and the plane fit are independent, and solving them one after the other is exact.

```ts
// packages/explorer/src/@types/mosaic/BackgroundPlane.ts (new)
/** One filter's large-scale sky, MJy/sr: v = c0 + a·ξ + b·η in the gnomonic plane about `centre` (a unit vector). */
export type BackgroundPlane = { centre: Vec3; coefficients: Vec3 };
```

**Store.**
- The mosaic slice gains `planes: Record<FilterId, BackgroundPlane>`, a measured resource like `offsets` (emptied by `selectionReset` with it), set by a new `planesMeasured`.
- `MosaicDisplay` gains `planes` (`{}` unless the `gradient` step is on). Planes and seam offsets apply independently.

**Render.**
- Each draw's background is the plane in chunk uv: `background: Vec3` = (constant, d/du, d/dv), from the pure util `drawBackground(display, source)`.
  - The constant is the coadd's offset plus the plane at the chunk centre (uv 0.5, 0.5) less its c0: c0 is the sky itself, which the stretch's measured sky (raw percentiles) still expects; subtracting it would put the sky below black. The slopes are the plane's gradient through the chunk's WCS Jacobian (`tanPixelToSky`).
  - Linearising over one chunk is exact for a plane up to the TAN-to-gnomonic difference, which is about 1e-6 over 33″.
- Accumulate subtracts `dot(background, vec3(1, uv − 0.5))` where it subtracts `tileOffset` today, and in `rawAt` for the saturated value.

**Recipe:**

```ts
// packages/shared/src/@types/processingRecipe/steps/input/GradientStep.ts (new)
/** Flatten gradient: subtracts each filter's measured background plane, so a large-scale sky gradient goes.
 * No params: planes are fitted from the overlap strips, not authored. */
export type GradientStep = { kind: 'gradient' };
```

`STEP_REGISTRY` gains `gradient` after `background` (optional, label "Flatten gradient", no fields). `BackgroundStep` is unchanged.

**No colour cast.** Each filter's sky is flat after the plane; the balance step then lands that sky on neutral grey. The Fornax A preset turns on `gradient` (it already has balance).

### Look: macro controls (C11)

**Person and job.** As a visitor or the owner authoring a preset, I need six plain controls that move the image the way their names say, so I can make the image my own without learning 30 fields. Their ranges are wide enough for a different mood (a darker, moodier sky; soft or crisp stars), not a narrow band around one "correct" render.

**Place.** The first row of the Render section, open by default, above the steps. The steps stay below, as today.

**Recipe.**

```ts
// packages/shared/src/@types/processingRecipe/steps/finish/LookStep.ts (new)
/** Six trims on the tuned steps, each −1..1, 0 = as tuned. Applied to the display row, in the pixel path only. */
export type LookStep = {
    kind: 'look';
    brightness: number;
    contrast: number;
    colour: number;
    background: number;
    stars: number;
    nebula: number;
};
```

- `STEP_REGISTRY` gains `look` first, required, defaults all 0.
- A file without it parses to neutral, so every preset and save keeps its look.
- Presets carry no look step: a preset's character is its tuned fields.
- Save as… stores the look as is, with no bake (D11 rule).
- Reset sets the look's trims back to the source preset's values, which is 0 for every shipped preset.

**Mapping.** A registry, `LOOK_MACROS` in `processingRecipes/look.constants.ts`: one row per key, `{ label, apply(value, display) → display }` over the `MosaicDisplay` row.
- `applyLook(display, look)` (pure) folds the rows over the row `mosaicDisplay` built, as its last step. An off tone, saturation or local contrast step is already its identity there, so every macro acts with no special case (C11).
- The streaming saga reads its local contrast from that same row (C16), so a nebula trim on an off step fetches the base view it draws.

| Macro | Label | Moves (MosaicDisplay) | Shape |
| --- | --- | --- | --- |
| brightness | Brightness | gain | × 2^(2 v), ±2 stops |
| contrast | Contrast | tone.contrast | × 2^v |
| colour | Colour | saturation.saturation | × 2^v |
| background | Background | each layer's `sky` (its black) and its balance anchor's `low` | + v · 4 σ₀ of that filter; positive is darker, every filter's black moving the same number of its own σ |
| stars | Star softness | the stretch knee: `STAR_KNEE_FIELD[stretch.soften]` (softness, or noiseSigmas) | × 2^(−1.5 v); positive is a lower knee, softer and larger stars |
| nebula | Nebula detail | localContrast.detail, compress | detail × 2^v, compress + 0.5 v, clamped 0–1 |

The constants were tuned by eye on Carina and Orion (plan Task 16), with the bench watching for defects. Star softness also lifts faint nebulosity, because the knee is shared. Brightness balances that, and the coupling is the physics of the asinh knee, not an accident of storage.

**UI (ui-ux.md).**
- Six sliders (`Slider` with `FilterNumbers`-style typing), centred, each with a tick at 0.
- Every slider resets on double-click, and the row's `ResetButton` resets all six (Interaction 4).
- The label leads; there is no explanatory text in the row (owner rule). Units show only in a tooltip on the control.
- **Rule 7, one way to do a thing:** the steps set a look and the trims adjust it. Two layers for two people, not two ways to do one job.
- 400-wide: the sliders stack in one column. The brief carries the design-brief template.

### Stars: white cores, halo colour (C14) (later task)

- **Data:** serve `L<k>/<cx>_<cy>.mask.gz` through the existing `/levels/` route (the preview pyramid wrote them with no reader). Each chunk uploads an r8uint mask texture beside its values; the draw binds it as accumulate g1 b2.
- **Accumulate:** `sat` is feathered: 1 within √½ data px of a tap that is +Infinity or has the SAT bit, falling by a smoothstep to 0 at 1.5 data px (the 1 px gutter plus half a pixel, so the feather matches across chunk seams). It is added into the luminance target's `a` by every draw, whatever its luminance weight.
- **Chroma:** sat enters the confidence weight every chroma tap already uses (C17), so a core neither greys its halo nor tints it with its one saturated filter's hue.
- **Output, the one site (C14):** after the finish, `f = mix(f, vec3(1), min(sat, 1) · smoothstep(0.8, 0.95, Y(f)))`. This is STIFF's "white if any channel saturates" at display white, gated by the finished luma: after the finish, so a tone curve that tops out under 1 cannot grey a core; gated, so a core the preset clipped to a colour (a white disc on that plateau reads as a sticker) keeps it. It is the identity with no saturation. The output pass binds the main view's luminance target to read `sat`; the resolve is unchanged.
- **Result:** a white core, its halo in the stars' own colour, the halo's colour carried by the low-resolution chroma. Judged by eye on the before/after; the bench's star-ring colour flags halos that lost their colour or posterised.
- **Dropout fills** (FILLED without SAT) stay ordinary pixels.

### Press bench (C13) (later task)

**Person and job.** As the owner, I need numbers per kind of region that show where a colour change introduced a defect (a cast, a gradient, grain, a posterised halo, colour lost around stars) or drifted far from NASA's release, so the eye's judgement is checked by data. The numbers guide; they are not a score to minimise, and a preset may differ from NASA's on purpose.

**Where.** `tools/pressBench/`, beside `seamCheck`:
- `npm run press-bench -- --url <dev server> [--field <id>] [--baseline write]`.
- It needs the dev server, the API, a GPU and `python3` with `requirements.txt`, so it is not in CI.

**Fields.** `pressBench.constants.ts` lists, per field:
- id, NASA image URL and sha256, preset id, selection (skycell names), and a hand-set `view` (ra, dec, fov, rotation) used only when the image carries no AVM.
- The first set: Carina, Galactic Centre, Abell 3128, Fornax A and Orion (the press fields with a preset).
- References download to gitignored `tools/pressBench/.refs/`.

**Render.**
- The TypeScript driver opens the app as `seamCheck` does (`launchGpuChromium`, Vite import of a page module), chooses the field's preset and selects the field.
- **The view:** from the reference's AVM (`Spatial.ReferenceValue`, `ReferencePixel`, `ReferenceDimension`, `Scale`, `Rotation`), read from its XMP packet, else the field's `view`. The canvas takes the reference's aspect at `BENCH_WIDTH_PX` wide, and the reference is resampled to the same size, so both cover one footprint at one pixel scale.
- The driver is the only AVM reader; it writes our PNG, the resampled reference and the view, then runs the Python metrics on that folder.

**Register (Python, `tools/pressBench/metrics/`).**
- Start from the identity (the render was framed on the reference's footprint), refined by star ICP (the scratch `orion/icp.py` method) to an order-2 polynomial, because our sky is AIT and theirs is TAN.
- The fit's residual (px) is reported. Over 1.5 px fails the field.

**Region masks** are computed from the registered reference and saved as PNGs per field:
- **stars:** difference-of-Gaussians peaks, a disc of the measured core radius.
- **star rings:** an annulus of 1–3 core radii.
- **dust:** luma under its 64 px median by more than k MAD, inside the nebula envelope.
- **bright nebula:** smoothed luma above p70, minus stars.
- **background:** smoothed luma under p20, minus stars and dust.

**Metrics.** Per region, reported as median, p10 and p90, never a lone mean. In OKLab, on 8-bit sRGB as seen. "Watch" says which way is a defect, not a goal.

| Measure | Regions | Definition | Watch |
| --- | --- | --- | --- |
| Luma noise ratio | background, nebula | MAD(L − G₂(L)) ours / NASA | grain: well above 1 |
| Chroma noise ratio | background, nebula | MAD of \|ab − G₂(ab)\| ours / NASA | colour grain: well above 1 |
| Detail colour | star rings, dust | ΔE_ab and hue-angle difference, per star / per lane pixel; and the ring's chroma, ours / NASA | colour lost or posterised around stars and in lanes |
| Colour offset | every region | median ab offset vector, ours − NASA | an unintended cast |
| Cast and gradient | background | plane fit of a, b (and L) over the field: offset and slope per degree, each image on its own | a slope in ours where NASA's is flat |
| Detail per scale | nebula, dust, stars | band-pass energy of L, ours / NASA: local (DoG 1–2, 4–8 px) and global (16–32 px) | detail smeared or overcooked |
| Tone | every region | L at p5, p50 and p95, ours − NASA | crushed blacks or clipped highlights |

**Output.**
- `tools/pressBench/out/<run>/<field>.json`, side-by-side and difference PNGs, and a markdown table.
- `tools/pressBench/baseline.json` is checked in. A run prints the delta per metric against it, and `--baseline write` replaces it after a review.
- **Python deps:** numpy, scipy, scikit-image, Pillow, in `tools/pressBench/requirements.txt`.

## Costs

**Per drawn frame.** The loop draws only when the view or display changes (`frameLoop.ts:114`). Estimated for 3456 × 2000 device px (1728 × 1000 at dpr 2); plan Task 19 measures it.

- **Chroma passes:** box-across reads every display texel once (with its luminance texel), W · H whatever f, at most f per fragment; box-down W · H / f; across and down 13 · W · H / f² each. At f = 2 about 7 M texel pairs and 45 M taps; measured +0.7–0.85 ms at fov 0.5° (f 2) and within the runs' noise at 0.05° (f 15) (ADR 0002's colour note).
- **Output:** one more bilinear sample per pixel.
- **Accumulate:** one more rgba16float attachment write per fragment, offset by the deleted luminance pass (a whole accumulate of the luminance filter's chunks).
- **Composite:** one more r16float `min` write per group.
- **Coverage fill:** the same four passes into a target of about 180 × 105 (a 173 × 2000 strip), one more output sample. The frame without colour noise measures 5.3–5.4 ms at fov 0.5° (f 20) and 5.6–6.2 ms at 0.05° (f 192), against 5.4 ms before the box passes.
- **Total:** estimated +0.5–1 ms per drawn frame, against no cost at rest; measured +0.7–0.85 ms for the colour noise at fov 0.5° and within noise at 0.05°, 6.0–6.2 ms a whole frame with it on (ADR 0002's colour note).

**Memory.** Weakest-SNR target 13.8 MB (r16float); chroma targets 2 × 8 B × W·H/4 = 28 MB at f = 2.

**CPU.** The plane fit is 3 rounds of a 3 × 3 normal-equation solve over at most about 120 bins × 4 sides × 256 coadds × filters, under 5 ms, per measure batch.

## Ground preparation

**Method:** refactor-ground, run without a checkpoint (the owner handed the design over). There is no `.claude/refactor-ground.md`. The data shapes live in `packages/shared/src/@types/processingRecipe/`, `packages/explorer/src/@types/{mosaic,overlay}/` and the byte layout in `overlayShaders.constants.ts`. A wrong shape costs a GPU layout change at each of `packDisplay`, the WGSL and `gpuCheck`.

**Data delta.**

| Contract | Change | Kind |
| --- | --- | --- |
| `LayerParams.group` | `number \| 'luminance'` → `number`; `+ luminance: number` | breaking (internal) |
| Layer record (48 B) | anchor vec3f @0, **luminance @12** (was tileOffset), **background vec3f @16**, sky @28, spread @32, filterGain @36, stretchSigma @40, fadeSigma @44. A vec3f aligns to 16 B, so `background` cannot stay at @12; prep 2 leaves @12 padding, Task "luminance" fills it | layout |
| Anchor record | `group -1` sentinel gone; `+ luminance @32` (32 → 48 B stride) | layout |
| Luminance target | written by every group pass; `a` → Σ sat (Stars) | contract |
| Members target `a` | unused → Σ colour SNR | contract |
| New targets | weakest SNR (r16float, min); chroma pair (rgba16float, ≥ ½ res); fill pair (rgba16float, coarse) | growth |
| Display target alpha | 1 → the colour coverage `sum.a` (0 = no data, as before) | contract |
| Display row | `+ chromaFade @132` (fits the 144 B pad) | growth |
| Blur frame row (32 B, was `Contrast`) | one layout for local contrast's and chroma's rows; chroma's σ 0 = off | rename |
| `DrawPlan` / `FramePasses` | `luminance`, `luminanceCount` deleted | deletion |
| `OverlayDraw` | `fileSetName` → `background: Vec3` | changed |
| `MosaicDisplay` | `+ planes`; `+ chroma` | growth |
| Recipe | `+ look`, `+ chroma`, `+ gradient` kinds; `luminance.filter` gains `'mix'` | additive, v2 |
| Mosaic slice | `+ planes` | growth |
| `FilterChart` | `luminance` prop deleted | deletion |
| `selectLocalContrast`, `luminanceFilter` | deleted | deletion |

**Greenfield cross-check.** Reasoned from the requirements alone, not from the incumbent types:
- **Luminance as a per-filter weight:** agrees (C1). The incumbent's `'luminance'` group was the bolt-on.
- **Luminance filter outside the mix** (drawn set = mix ∪ {L}): diverges.
  - The real constraint is DuJ5 and the chart: luminance chooses from the area mix, and fetching follows the mix.
  - With every mixed filter hued, the only "luminance-only" need is NASA's F146, which C8 solves with an explicit green. So the incumbent shape is kept, and the price is that F146 adds signal to green in two presets.
- **Joint solve of offsets and surface:** diverges, but sequential is exact here (the plane cancels in pair differences). Kept.
- **Macros:** greenfield would store either absolute macros or trims. Trims kept (C11), because an absolute macro would be a second home for its fields.
- **Chroma blur at half resolution:** agrees.

**Verdict per touchpoint.**

| Touchpoint | Verdict |
| --- | --- |
| Folder budget | **blocker today:** `shaders/`, shared `processingRecipe/steps/`, `processingRecipes/steps/`, `@types/mosaic/` and `utils/display/` hold 12 entries each, the cap `tests/conventions/folderSize` enforces, and this work adds 1–3 files to each → **prep 0** |
| `layerColours`, `layerGroups` | deletion of the luminance argument: un-braids |
| `FilterChart`, `FilterBand`, `luminanceFilter`, `selectAreaColours` | deletion (the luminance filter's no-hue band) |
| `resolveColour`, `resolve.wgsl` | deletion of the luminance-alone branch and guard |
| Streaming saga's local contrast | **knot today:** a second reader (`selectLocalContrast`, stored recipe) beside the display row's → **prep 3** |
| `balanceWeights` | growth (one rule replaces its exception) |
| `drawnRecipe` | changed in place (the luminance branch substitutes instead of turning off); no new branch |
| `planDraws`, `encodeFrame`, `frameLoop` | deletion (the luminance pass goes) |
| `anchor.wgsl` | deletion of the sentinel `continue`; growth of a weight |
| accumulate / composite / resolve / output WGSL | growth (an attachment, a target, two lines each) |
| Chroma blur | **bolt-on today:** a second copy of the separable Gaussian in `contrast.wgsl` → **prep 1** |
| Per-draw background | **bolt-on today:** a plane beside `tileOffset` would be a second per-draw background term looked up by `fileSetName` in `packDisplay` → **prep 2** |
| Measure saga | growth (a sibling of `seamOffsets`) |
| `STEP_REGISTRY`, step types, presets | growth (rows) |
| Editor | growth (`look` row component; fields render from `FieldSpec`) |
| Mask reader (stars) | growth of the chunk upload (a second texture), with its own task |
| Bench | new tool, a sibling of `seamCheck` |

**Prep commits, in order, no behaviour change:**

0. **Folder room.** Moves only, split by concern:
   - shared `@types/processingRecipe/steps/` and `processingRecipes/steps/` → `input/` (background, normalise, fade, stretch), `colour/` (colour, combine, luminance, balance), `finish/` (localContrast, tone, saturation, display): the accumulate, composite/resolve and output passes;
   - `shaders/contrast.wgsl` → `shaders/blur/` (where `blur.wgsl` and `chroma.wgsl` land);
   - `@types/mosaic/{MosaicDisplay,AnchorLayer,LayerGroups,ToneParams}.ts` → `@types/mosaic/display/`;
   - `utils/display/{contrastFrame,frameViews,devicePx}.ts` → `utils/display/frame/`, with their geometry constants into `frame.constants.ts`;
   - the seam tests in `tests/levels/` → `tests/levels/seams/`, beside the plane test to come.
   - **Proof:** typecheck, the suite (the folder-size test included) and `gpu-check` unchanged.
1. **One Gaussian kernel for every blur.**
   - `shaders/blur/blur.wgsl` holds the normalised separable Gaussian over a `vec4f` tap (`fn blurTap(at) -> vec4f`, defined by the including shader) and a generic `fs_blurDown` (pass-through tap). `contrast.wgsl` keeps only its across tap.
   - `blurPipelines` takes the target format; `blurPasses` the target format and size and the across pass's sources (bound from 1, in order). The WGSL `Contrast` row becomes `BlurFrame` (same layout); the TS `ContrastFrame` becomes `BlurFrame & { view }`, so the chroma frame carries no view it does not have.
   - **Blockers:** `contrast.wgsl:17` (the kernel, with `fromDisplay: bool` branching the tap), `gpu/blurPasses.ts:23` (format fixed to `LOCAL_CONTRAST_TARGET`).
   - **Proof:** the seam check's `contrast` mode and `gpu-check` unchanged.
2. **The per-draw background is a plane in chunk uv.**
   - Layer `tileOffset` f32 → `background` vec3f @16 (constant, d/du, d/dv; layout in the data delta). Accumulate evaluates `dot(background, vec3(1, uv − 0.5))` at both sites (`accumulate.wgsl:32` and `:37`).
   - `OverlayDraw.fileSetName` → `background: Vec3` from the pure `drawBackground(display, source)`, which today returns (offset, 0, 0). `packDisplay` stops looking up offsets.
   - **Blockers:** `packDisplay.ts:57` (`display.offsets[fileSetName]`), `@types/OverlayDraw.ts:13`.
   - **Proof:** identical pixels (gpu-check, the seam check's five modes).
3. **One reader for the base view (C16).** `streamLevelsSaga` takes its local contrast from `selectMosaicDisplay(state, mix).localContrast`; `selectLocalContrast` is deleted.
   - **Blockers:** `streamLevelsSaga.ts:157` and `:192`.
   - **Proof:** the streaming saga's tests unchanged; a new case pins that the base view's chunks follow the display row.

There is no prep for the luminance split: it cannot be done without the hue change, because the luminance filter has no colour group until it keeps its hue. It is the first core commit.

**Growth, in one line:** `widestFilter` · the synthesised channel · `luminance` weight + `luminanceWeights` · `'mix'` source · `chroma` step and passes · weakest-SNR target · coverage fill (confidence weight, fill passes) · `gradient` step + `backgroundPlanes` + `planes` · `look` step + `LOOK_MACROS` + `applyLook` + Look row · mask route + texture · `tools/pressBench`.

**Adjacent findings (backlog, not in this work):**
- `solveOffsets`'s comment says "at most 16 tiles", but the cap is now 256, so its dense solve is 256² per group (fine, but the comment is stale).
- `BALANCE_MIN_SPAN`'s comment cites "green in a blue + red mix", which C3 makes false. Fix it in plan Task 6, because the rule it explains changes there.

## Tasks (for the plan)

Each group is its own diff, in this order. The plan numbers them 1–21.

1. **Prep (plan Tasks 1–4):** prep 0–3 above.
2. **Core colour (5–12):**
   1. Luminance becomes a weight: hues keep the luminance filter, the luminance target becomes accumulate's second attachment, and the luminance pass, `DrawPlan.luminance`, the anchor sentinel, the group variant, the chart's no-hue band and the resolve's luminance-alone branch are deleted.
   2. The synthesised channel in `balanceWeights`, and its tests (bicolour weights, one fed channel → grey, three spread unchanged).
   3. Substitution: `widestFilter`, `drawnRecipe`, the tip text.
   4. The `'mix'` source and `luminanceWeights` (C15).
   5. Chroma fade: the `chroma` step (its `fade`), the members target `a`, the weakest-SNR target, the resolve.
   6. Chroma smoothing: the step's `radius`, `chromaFrame`, `chroma.wgsl` across tap, output recombine, inert under a colour map.
   7. Coverage-aware colour (C17): coverage as the display alpha, the confidence weight, the fill passes, the output mix.
   8. Presets: F146 green (C8), `chroma` on in the hue presets, and Orion trying `luminance: 'mix'`. Each is judged on the before/after, by eye.
3. **Background (13–14):** `backgroundPlanes` with its tests (a synthetic tilted mosaic recovers its plane; a bright blob does not tilt it) and `planes` in the store; then the `gradient` step, `drawBackground` with slopes, a seam-check mode and the Fornax A preset.
4. **Look (15–16):** the `look` step type and registry row, `LOOK_MACROS`, `applyLook` with tests (0 is the identity; each row moves only its fields); then the Look row component per ui-ux.md.
5. **Stars (17–18):** the mask route and texture; then sat in the luminance target, white cores, sat in the confidence weight.
6. **Frame cost and the ADR 0002 note (19).**
7. **Bench (20–21):** `tools/pressBench`, its baseline, run over the five fields on `main` and on the branch. The report goes beside the PR.

## Before/after per preset

Shots from `npm run shot` at a fixed view per preset, before (main) and after each task group, shown side by side and judged by eye as images: mood, depth, colour harmony, how stars and dust read. Once the bench exists, its defect table rides beside them.

| Preset | View | Expected change |
| --- | --- | --- |
| Spread hues | NGC 2862, `ra=141.2258&dec=26.7148&fov=0.5` | 3 filters: chroma only. A 2-filter area: magenta → bicolour. Luminance on: no more magenta or grey |
| Fixed hues | same | chroma only (every channel already fed) |
| NASA Carina | Carina field centre | chroma only |
| NASA Galactic Centre | GC field centre | chroma only; gradient stays off (real extinction) |
| NASA Abell 3128 | A3128 centre | F146 joins green; chroma |
| NASA Fornax A | Fornax A centre | F146 joins green; gradient flattened; chroma |
| Orion (approx.) | `ra≈83.8 dec≈-5.4` | chroma; luminance `'mix'` judged on grain; footprint slivers take their neighbours' hue, the top-right cells lose their dark-red cast |
| MAST-like | NGC 2862 | none (colour map: luminance, chroma and balance inert) |

Each row is judged first as an image; the expected change is what to check is there, not the whole verdict.

## ADR 0002 note (to add in plan Task 19)

> ### Colour note (2026-12-14): true LRGB, chroma, gradient and look
> Owner: "implement it the proper way".
> - **Luminance:** every mixed filter keeps its hue. Luminance is a per-layer weight into one target, filled by the group passes; there is no luminance group, pass or sentinel. A named luminance filter the area lacks is substituted by the widest mixed filter. `'mix'` (all mixed filters, inverse variance of each one's normalised value at level 0) is the default.
> - **Channel balance:** a channel no group feeds is synthesised as the mean of the fed ones, so two filters give a bicolour and a flat spectrum always reads white.
> - **Chroma:** the optional `chroma` step ("Colour noise") blurs colour as a ratio of blurs in display-linear light at half resolution or coarser (luma exact), and fades it to grey under the weakest group's SNR.
> - **Gradient:** the optional `gradient` step subtracts one plane per filter, fitted from the edges strips in the measure step, so it cannot step at a border. Seam offsets and planes apply independently. Prepare is untouched.
> - **Look:** the required `look` step holds six trims, neutral at 0, folded over the display row `mosaicDisplay` builds (an off step is its identity there), never in `drawnRecipe`: the editor shows stored fields, so a trim applied there would be written back into a field. The streaming saga reads local contrast from that same row.
> - **Coverage:** the display target's alpha is the share of the mix's colour weight with data. Where it is under 1, a pixel's chroma comes from its neighbourhood's confident pixels (a 20″ fill blur), its luma stays its own: no hue jump at footprint edges, no data masked.
> - **Chroma off** draws `CHROMA_IDENTITY` (radius 0): σ 0 skips the passes, no flag.
> - `version` stays 2: every new kind (`chroma`, `gradient`, `look`) has a default that draws as before. Two looks do change, accepted with no external users yet: a saved v1/v2 recipe's luminance filter now takes a hue in the spread like any mixed filter, and a luminance step with no `filter` key reads `'mix'`, the new default.

## Risks

- **Footprint luma steps:** the coverage fill makes a sliver's hue continuous but keeps its own brightness, so a sliver lit by fewer filters can still read as a faint band. The by-eye pass on Orion judges it; feathering luma is a follow-up only if it does.

- **Halo bleed:** luma-weighted chroma carries a bright star's colour up to about 2σ into faint sky. At the default 1.5″ that is about 3″. The bench's star-ring ΔE watches it.
- **Plane fit:** in a small selection on a big galaxy (Fornax A at ≤ 16 skycells), a halo that survives the start mask can tilt the plane. It is opt-in, and the bench's background slope shows a tilt.
- **Screen edge:** the chroma blur is one-sided within 3σ_s of the screen edge, so colour there can shift slightly while panning at high magnification (σ_s up to tens of px).
- **Grey sky:** with `'mix'` luminance and the fade at k 3, faint coloured nebulosity can go grey. The fade is per preset, and 0 is off.
- **Black at trim 0:** each filter's black is still its `low` percentile, so on Fornax A F213's sky sits 0.3–0.5σ higher above black than the others' and its noise can tint the sky red. The next round is a robust per-filter sky estimate (the pooled p50 is nebula or halo in Carina, Orion and Fornax A, 4–8σ₀ above the true sky), with black a fixed number of σ₀ below it.

## Left to the builder

- Whether the output pass keeps a 1 × 1 chroma target bound while the step is off, or switches bind groups.
- The exact `CHROMA_SNR_CAP` (any value well above the largest fade k that keeps a 7-filter sum finite in half floats; 64 is suggested).
- Whether the Look row is its own component or a `StepRow` variant (decide under the `create-component` skill).
- The bench's DoG peak threshold and the mask k values, tuned on the first field.
