# ADR 0002 — A processing recipe is data: typed steps in a fixed order

- **Status:** Accepted
- **Date:** 2026-12-12
- **Decision-makers:** project owner, controller
- **Supersedes:** —
- **Superseded by:** —
- **Related:** [float-tiles plan](../superpowers/plans/completed/2026-12-12-float-tiles.md), [float-tiles design](../superpowers/specs/completed/2026-12-12-float-tiles-design.md) (row 6, "The recipe"), [ADR 0001](0001-webgpu-overlay-above-aladin.md)

## Context

Colour used to be a hard-coded pipeline with a settings object. The new product needs four looks (spread hues, fixed hues, NASA Carina groups, MAST-like), a visitor who tunes stretch and colour, saved looks that survive a reload, and the dev server holding the same files. Three consumers (store, localStorage, dev server) must agree on one format, and the format must tolerate growth without breaking files already saved.

## Decision

**A processing recipe is versioned JSON: an ordered list of typed steps that toggle and tune but never reorder. Presets are tracked JSON files. The shader is fixed, not generated from the processing recipe.**

- **Shape.** `ProcessingRecipe = { version: 1, id, name, updatedAt, steps: Step[] }` in `packages/shared/src/@types/processingRecipe/`, so the dev middleware and the explorer read one definition. Each kind appears at most once; optional ones may be omitted (superseded 2026-12-13: a parsed processing recipe holds every kind, on or off, see the enabled note). Kinds, in order: background, normalise, stretch, colour, combine, display. Prep (source, mask, crop, bin; a `verify` row is pending, Phase C) is fixed, shown read-only as `PREP_ROWS`, and is not part of a processing recipe: a step nobody can edit is a label.
- **Registry.** `STEP_REGISTRY` maps each kind to its order, type (the editor heading it sits under), label, defaults and field specs. The editor and the parser both read it, so adding a param is one edit.
- **Presets as JSON.** Four files under `packages/explorer/src/processingRecipes/presets/`, imported statically and parsed at load like any user file. Spread hues is the default. Presets are read-only; Save as... makes a user processing recipe with a random id. Saving captures what the visitor sees: the chart's per-filter colour picks are baked in as fixed colours (superseded 2026-12-13: the processing recipe holds the mix itself, see the D11 note).
- **Version and defaults policy.** `parseProcessingRecipe` returns the processing recipe or reader-worded issues, leaving the file untouched. An unknown version or kind, a value out of range, or colormap with any combine but Add is an issue. A missing param takes its registry default, so adding params needs no version bump (Phase C, pending: a missing `soften` will parse to `fixed`, so old saves keep their look). Only a breaking change bumps `version`, with one migration.
- **Pooled facts stay outside.** Measured facts (pooled percentiles, seam offsets) are derived into the display row by `selectMosaicDisplay`; the processing recipe holds intent only.
- **Why no shader generator.** A fixed WGSL pipeline reads the processing recipe as uniforms. A processing recipe edit therefore uploads no texture, compiles no pipeline and answers within a frame. Reordering steps is the only thing a generator would buy, and nobody asked for it.

Not decided here: editable prep (crop, a prep hash, rebuilds), reordering, processing recipes in the URL, production delivery.

### Phase D note (2026-12-13): colour groups

The colour step now also decides how filters are grouped: mixed filters with an exactly equal sRGB colour form one group, numbered in mix order (`layerGroups`), and the stretch runs once per group on the mean of its members with data. The weight is balanced over groups, not filters, and moves from the per-filter layer record to a per-group record. No processing recipe field changed and `version` stays 1; the one look change is add mode with repeated colours (and `colormap`, whose filters are all white and so one group), which no saved preset relied on. Spec: "Phase D: press-look steps".

Phase D also grows the step list and the presets. The kinds, in order, are now background, normalise, fade, stretch, colour, combine, luminance, tone, saturation, display; fade (Phase C), luminance, tone and saturation are optional, and combine gains `screen`. There are seven preset files: Spread hues, Fixed hues, MAST-like and four NASA maps (Carina, Galactic Centre, Abell 3128, Fornax A). A colour map rejects a luminance step, as it rejects any combine but Add: a map has no chromaticity for a luminance layer to keep. Every step a preset lists carries every param, so a changed registry default cannot quietly change a preset (the "every preset parses" test holds each file to its own steps).

### D11 note (2026-12-13): the processing recipe holds the mix

Owner ruling: "the recipe should also include the filter bands". A processing recipe now holds its mix, which filters are on and each one's colour, and is the mix's only home: the chart's colour slice is gone, so choosing a processing recipe sets the chart, a band change marks the processing recipe modified, and Save stores it as is (no bake).

- **Shape.** `ProcessingRecipe = { version: 2, id, name, updatedAt, mix: MixLayer[] | null, steps }`, `MixLayer = { filter, color? }` in `packages/shared/src/@types/processingRecipe/`, entries in filter-id order. An entry's `color` is the filter's colour; without one it takes the colour step's hue. A null mix is each area's default three filters, still a value the processing recipe holds.
- **One hue mode.** With the colour on the entry, `spread` and `fixed` say the same thing, so they fold into `hues`: an uncoloured entry is spread blue to red over the drawn filters. `colormap` stays and ignores entry colours.
- **Version 2, one migration** (this ADR's policy for a breaking change). `parseProcessingRecipe` reads version 1 through `upgradeV1`: a `fixed` step's colours become entries (plus the luminance filter, uncoloured), and a `spread` or `colormap` processing recipe gets a null mix. A file on disk stays version 1 until its next save.
- **Presets** carry their mix: the NASA maps as published; Fixed hues its eight colours; Spread hues and MAST-like null, so the default look and fetch count stay as they were (owner ruling).

Spec: "Phase D addendum: the recipe owns the mix".

### Phase E note (2026-12-13): neighbourhood steps and balance

Local contrast is a neighbourhood step, so it cannot run per pixel on the layer stack: it runs on the composited screen image, blurred from a padded base view (a second render of the same scene, wide enough that the blur has no edge), and the output pass reads that base. Balance needs anchors (the sky and white of each mixed filter) that depend on the stretch, combine and colour steps and the pooled stats, not on gains or overrides, so they run through the same pixel path as the image (an anchor pass), not a CPU twin of the stretch. Cross-step rules ("a colour map needs Add", "luminance and balance need Filter hues") live in one table, `PROCESSING_RECIPE_RULES`; `parseProcessingRecipe` and the editor both read it (`processingRecipeConflicts`, `choiceConflicts`, `enableConflict`), so a rule is written once. `version` stays 2: `localContrast` and `balance` are optional kinds. Spec: "Phase E".

### Enabled note (2026-12-13): a step switched off keeps its values

Owner ruling: switching a step off and on again must not lose its edits. On/off was presence in `steps`, so switching off deleted the values; it is now a flag. Every step carries `enabled: boolean`, and a parsed processing recipe holds every kind once, in step order: off is `enabled: false`, never absence, so the values have one home whichever way the switch is.

- **Parse defaults, no version bump.** A listed step without `enabled` is on (what every file before the flag meant); a kind a file omits is its registry defaults, on only when required (`defaultStep`). Saves, localStorage and the presets keep their look. `enabled` must be a boolean, and false on a required step is an issue.
- **Off draws as absent.** The pixel path, the cross-step rules and the idle notes read `enabled` (`enabledStep`), so an off step changes nothing on screen and breaks no rule. Its values still count for "modified" and are saved: they are what comes back when it is switched on.
- **Presets stay as written.** They list only the steps they use; an omitted kind follows the registry defaults, as switching it on did before. The "every preset parses" test holds each listed step to the file, now with `enabled: true`.
- **Reset** puts back the values of the processing recipe `current` came from (`selectSourceProcessingRecipe`, the registry defaults without one) and never touches the switch.

### Drawn note (2026-12-14): cross-step rules replaced by derivation

Owner ruling: invalid settings are prevented, not warned about. The cross-step rules table (`PROCESSING_RECIPE_RULES`, its parser pass and the editor's disabled picks and notes) is gone; this supersedes "colormap with any combine but Add is an issue" above and the rules paragraph of the Phase E note. The stored processing recipe is intent and is never rewritten for context: `drawnRecipe(recipe, areaMix)` derives what is drawn, and the display, the chart and the step editor read it (`selectDrawnRecipe` for containers). Under a colour map Combine draws as Add and Luminance and Balance as off, and the editor hides their rows; a luminance filter the area lacks draws as off. A file with a colour map and Lupton now parses, and Reset can no longer restore a combination the parser rejects.

### Opacity note (2026-12-14): the mosaic's opacity is the viewer's

Owner ruling: opacity leaves the recipe. It changed with every preset pick (0.8 in some, 1 in others), which read as a colour change, and a fade the viewer set was lost on the next pick. The display step keeps `gain` only; the mosaic opacity is view Intent in the layers slice (`mosaicOpacity`, default 1), set from the Debug panel's Layers section beside the sky layers it fades over, and handed to the overlay by `layersSaga` (`setOpacity`). `packDisplay` takes it beside the display row, so the uniform layout is unchanged. No version bump: the parser drops a stored display `opacity`, so saves and localStorage load as before.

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
> - **Frame cost:** measured by gpu-check's `frame-cost` on an Apple Metal adapter, a whole frame at 3456 × 2000 device px (three groups, colour noise at 1.5″ and fade 3): 6.0–6.2 ms with chroma on, 5.3–5.4 ms off at fov 0.5° (the colour noise 0.7–0.85 ms per drawn frame), and 6.0–6.1 ms on, 5.6–6.2 ms off zoomed in to 0.05° (within the runs' noise), against the spec's +0.5–1 ms estimate. Both frames carry the 20″ coverage fill; its box passes read every screen texel once and loop at most f per fragment, so the cost holds as f grows (one f² loop per fragment cost 60 ms at fov 0.1°). There is no cost at rest: the loop draws only when the view or display changes.
> - **As built since:** a saturated core (a +Infinity or `MASK_SATURATED` tap, feathered over 1.5 data px) draws display white after the finish, gated by the pixel's luma from 0.8 to 0.95, so a tone curve that tops out under 1 cannot grey a core and a core the preset clipped to a colour paints no white disc; the chroma taps skip it.

### Exposure note (2026-12-15): exposure in stops replaces the display step

Owner ruling: brightness is a photographic exposure. The Stretch step's `exposure` (stops, −3 to +3, default 0) scales every filter's normalised signal by 2^exposure before the curve, `white` staying the clip; the display step and its post-stretch `gain` are gone. Exposure lives once, in the display uniform: accumulate multiplies it into each layer's gain (the saturated-pixel inverse with it; the fade and the colour SNR read the ungained sample) and the balance's anchor pass applies it too, or the balanced sky takes a cast away from 0 stops. The look's Brightness trim moves exposure. `version` stays 2: the parser folds a stored display `gain` g into `exposure` = log2 g in tenths of a stop (an exposure already there wins), which moves a saved look a little, since the gain acted after the curve.

## Consequences

### Positive
- One format, three homes (store, localStorage, dev disk), one parser.
- Presets, saves and the editor share one path; a new param costs a registry entry.
- Render edits cost no fetch and no pipeline rebuild.

### Negative
- Step order is a code fact, not data: reordering needs a new decision.
- The defaults-fill rule means a changed default silently changes old saves that omitted the param.
- A step the shader does not know needs a shader change, not only data.

### Neutral / forward-looking
- When prep becomes editable its steps join `steps` with registry defaults, no version bump.
- A saved processing recipe from a future version is rejected with an issue, not guessed at.

## Implementation notes (non-binding)

`parseProcessingRecipe`, `upgradeV1` (D11) and `sameValue` (D11a; was `stepsEqual`) are pure utils under `packages/explorer/src/utils/processingRecipe/`, the step lookups (`stepOf`, `enabledStep`, `defaultStep`, `resetStep`) under its `steps/`; turning a processing recipe into GPU uniforms (`mosaicDisplay`, `measuredRanges`, `layerGroups`) lives in `packages/explorer/src/utils/display/`; `processingRecipePersistenceSaga` hydrates from localStorage and `GET /processing-recipes` with the newest `updatedAt` winning per id.

## References

- Design: "The recipe" and "Persisted format" sections of the float-tiles spec.
