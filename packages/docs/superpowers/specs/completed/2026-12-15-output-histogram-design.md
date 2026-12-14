# Output histogram: design

Status: **ruled, 2026-12-15** (feat/output-histogram). The owner's rulings on the draft are folded in (the last **owner** line under Rulings). Execution waits until the WESL migration lands on `main`.
- **Branch:** `feat/output-histogram`, rebased onto `main` at `9aa0bb5` (the WESL migration, PR #24). Shader paths are that layout's, under `services/mosaicOverlay/shaders/`: `output/fragment.wesl` (the output pass's bindings and entry), `output/clip.wesl` (new, plain functions), `lib/display.wesl` (the `Display` struct and its byte-layout table), `lib/constants.wesl` (TS mirrors only), pinned by `tests/services/mosaicOverlay/shaderConstants.parity.test.ts`. The `wesl-shaders` skill holds the rules.
- **Packaging:** one PR. The two prep commits come first, then the feature.
- **Plan:** `packages/docs/superpowers/plans/2026-12-15-output-histogram.md`.
- **Simplicity pass (2026-12-15):** entanglement-radar run over this spec and the plan; results at the end ("Radar").

Owner rulings are marked **owner**. The author's choices are marked *call* and collected under "Calls made".

## Intent

**Person and job.** As a visitor tuning a Roman field's look, I need to see how the finished picture's tones are spread and where blacks crush or whites blow out, so that I can set the stretch and tone without losing faint dust or star cores, the way I would in Lightroom.

**Why.** The look controls (stretch, tone curve, the look trims) move the picture's tones, and today the only feedback is the picture itself. On a dark sky mosaic, crushed shadows and blown cores are hard to see by eye: a black sky that has lost its faint dust looks like a clean black sky. A histogram of the exact colour on screen, with clip warnings and an overlay that shows *where* the clipping is, is the tool photographers already know for this job.

## Goals, non-goals, anti-goals

- **Goals:**
  - A histogram of the mosaic pixels on screen, from the exact finished output colour, updated live as the view and the look change.
  - Three overlapping R, G, B channels, drawn additively: two channels overlapping read as their mix, all three as grey-white.
  - Black and white clip triangles, tinted by which channels clip at that end, with the share of clipped mosaic pixels beside each.
  - A clip overlay on the image: blue over crushed blacks, red over blown whites. Clicking a triangle pins it; hovering previews it.
  - A panel above Debug in the bottom-left column, shown only while a mosaic draws, collapsible.
- **Non-goals:**
  - Rows in the processing recipe (a separate task, **owner**).
  - A luminance histogram, per-filter histograms, or a histogram of the data before the stretch (the level histogram that measures stats is a different thing and stays as it is).
  - Dragging on the histogram to edit the look (Lightroom's region drag).
  - A keyboard shortcut for the overlay.
- **Anti-goals:**
  - **No CPU pixel loops.** Counting happens on the GPU, in the pass that makes the colour; the CPU only reads 770 numbers.
  - **No counting base-map pixels.** Aladin's pixels never enter the output pass; a pixel without mosaic data returns before the count.
  - **No frame stall waiting on `mapAsync`.** The frame loop never waits on a map; a readback that is still mapping is skipped, not queued.
  - The clip overlay as a recipe field, or folded into the recipe-derived display (**owner**).
  - A second copy of the output colour maths (a compute pass that re-derives the colour, or a CPU mirror of `finish`).

## Rulings

- **owner:** a panel above the Debug panel in the bottom-left column (`App.tsx`'s `bottomLeftColumn`), shown only while a mosaic draws (`selectMosaicDrawing`), collapsible like Debug.
- **owner:** Lightroom Classic style: three overlapping R, G, B channels, additive colours where they overlap, grey/white where all three meet.
- **owner:** it counts the visible mosaic pixels on screen, from the exact finished output colour; Aladin base-map pixels do not count.
- **owner:** black and white clip triangles top-left and top-right, tinted by which channels clip (white when all three), the % of clipped mosaic pixels beside each.
- **owner:** clicking a triangle toggles a clip overlay on the image (blue for crushed blacks, red for blown whites); hovering previews it.
- **owner (contracts, signed off):** `MosaicOverlay` gains `setInspect` and `subscribe`; `Display` row 34 (tail padding) becomes `clipInspect` (0 off, 1 shadows, 2 highlights, 3 both), packed by `packDisplay` from a second input beside `MosaicDisplay`; the overlay is view Intent in `store/mosaic` (`clipInspectSet`); `output` counts with `atomicAdd` into 3 × 256 u32 bins after the coverage early-return (superseded by ruling 6 below: a count pass); readback through one staging buffer, about 4 Hz, only after a drawn frame; `followHistogramSaga` puts `histogramMeasured`; an SVG component in the FilterChart style; R, G, B and clip tokens in `tokens.css` (see C9 for the clip tokens); the canvas config stays as it is.
- **owner (ground, signed off):** prep 1 groups the pass builders in `services/mosaicOverlay/gpu/` into a subfolder and extracts the output pass from `frameLoop.ts` into `encodeOutput`; prep 2 adds a group folder in `components/` for the bottom-left view tools. Prep commits first, same PR.
- **owner (rulings on the draft, 2026-12-15):** (1) `CLIP_TINTS` is one TS constant, mirrored into WESL as a const with a parity row; `tokens.css` gets R, G and B only (C9). (2) The clip % counts pixels with any channel clipped, with the two extra counters; the triangle's tint comes from the per-channel end bins (C4). (3) `clipPreviewSet` is accepted; the shader reads one derived value, a selector's `preview ?? inspect`, so neither field mirrors the other (C7). (4) `channelClip` is dropped: per-channel clip is derived from each channel's level 0 and level 255 bins; only the two any-channel counters are new data. (5) A `frame-cost` above +1 ms stops the counting task and reports to the coordinator.
- **owner (ruling 6, 2026-12-15, after the counting task's frame-cost gate):** the atomics in the output fragment cost +2.8 ms (chroma off) and +5.2 ms (on) at fov 0.5°, against a +1 ms budget; with them switched off the frame was back at `main`'s. So: count in a compute pass at readback (about 4 Hz) with per-workgroup shared bins merged into the global buffer, through the same output colour function as the fragment, so the counts are exactly the pixels on screen (C1, C2 unchanged). No atomics in the fragment; the clip tint stays there, as it needs none. The pass runs only on frames whose result will be read; the others cost nothing (gate: `frame-cost` within noise of `main`, the read frame's extra cost reported apart).
- **owner (ruling 7, before merge):** `encodeOutput` is deleted: once ruling 6 took the clear out of it, it only forwarded to `encodeFullscreen`, which the frame loop and gpu-check now call directly. Prep 1 below records it as built.
- **coordinator (2026-12-15):** the WESL migration lands first (landed: `9aa0bb5`). The clip tint goes in the output pass's `fragment.wesl` (the counting too, until ruling 6); any shared constant is hand-mirrored with a parity row, never injected from TS; no declared WGSL name of 2 characters or fewer.

## Calls made

- **C1. The bins are the 8-bit output levels, and "clipped" means the end levels.** A channel's level is `round(clamp(c, 0, 1) × 255)` of the sRGB-encoded colour the output writes (before the opacity premultiply, C3). Level 0 is a crushed black, level 255 a blown white. The count pass recomputes that colour per screen pixel through `outputColour`, the function the output fragment draws with (ruling 6), so it counts the bytes the screen shows.
  - **Why:** the canvas is 8-bit unorm (`initGpu` configures the preferred format), so the 256 bins are exactly the 256 levels on screen. A pixel at level 255 shows no detail whatever made it white: the pipeline's hue-keeping `fitUnit`, a white core, or a value within half a level of 1. Counting end bins needs no counters for exact zeros and ones.
  - **Rejected, ≤ 0 / ≥ 1 before a clamp:** there is no final clamp to test before. `finish` ends in `fitUnit(max(…, 0))`, so every channel is already in [0, 1], and the encode's `1.055 · 1 − 0.055` is not exactly 1 in f32: a "≥ 1" test on the encoded value misses blown pixels by one ulp. Testing the linear value instead would count a different colour from the one on screen.
- **C2. Whole pixels, not coverage-weighted.** Every pixel past the coverage early-return adds 1.
  - **Why:** the output draws a pixel at full strength whatever its colour coverage (`d.a` steers the hue fill, not the alpha), so a sliver pixel is as visible as any other. Weighting would also need float atomics, which WGSL does not have.
- **C3. The counted colour is the picture's, before the opacity premultiply and before the clip tint.**
  - **Why:** opacity blends the mosaic over Aladin; it is not part of the picture, so moving the opacity slider leaves the histogram still. The tint is a view on the picture, so turning the overlay on never changes the counts it shows.
- **C4. A pixel is clipped at an end when any of its channels sits at that end's level.** The % beside a triangle is the share of mosaic pixels clipped at that end, and the overlay paints exactly those pixels. Two counters beyond the bins hold them (words 768, 769). The triangle's tint shows which channels clip, from the bins' end levels.
  - **Why:** one rule makes the three signals agree: a triangle is lit if and only if its % is above 0 if and only if the overlay paints something. Per-channel counts alone cannot give the any-channel share (it is a union), so the % would disagree with the overlay.
  - **Price:** two conditional workgroup `atomicAdd`s in the count pass, only on clipped pixels.
- **C5. A pixel clipped at both ends (a pure red core, say) takes the highlight tint when both overlays are on.** One tint per pixel; the blown end is checked last, so it is drawn.
  - **Why:** such pixels are almost always saturated cores, where the blown channel is the one to fix.
- **C6. The y-scale is the square root of the count over the tallest interior bin**, shared by the three channels; the end bins are capped at full height.
  - **Why:** a sky mosaic is mostly dark background, so its black-end bins are orders of magnitude above the structure. Linear flattens everything but that spike to a line. `log1p` lifts a one-pixel bin to about 5 % of the height, so the histogram looks full everywhere and loses its shape. The square root keeps the shape familiar (a bin with a hundredth of the peak stands at a tenth of the height), which is how Lightroom's reads. The interior peak keeps a clipping spike at level 0 or 255, which the triangles already report, from flattening the rest. One shared scale keeps the channels comparable.
- **C7. The clip overlay is two stored fields: the pinned sides and the hovered side.** `clipInspect: ClipInspect` (`{ shadows, highlights }`, booleans) is written by `clipInspectSet`; `clipPreview: ClipSide | null` by `clipPreviewSet`. What the overlay draws is derived (owner ruling 3): `selectShownClip` is the hovered side alone while one is hovered, else the pins (`preview ?? inspect`).
  - **Why two fields:** leaving a hovered triangle must restore the pins. One field would have to remember the pins somewhere to restore them, a mirror. The pins and the hover vary independently.
  - **Why booleans, not the 0–3 code:** the two triangles toggle independently; the code is a packing detail of `packDisplay` (`shadows | highlights << 1`).
  - **Why `clipPreviewSet`:** hover has to reach the overlay, and the overlay is reachable only from a saga (accepted, owner ruling 3).
- **C8. The histogram has one writer, `histogramMeasured`, and is session-scoped.** The readback emits only when the counts differ from the last it emitted. A lost GPU hides it by derivation: `selectOutputHistogram` is null unless `gpu` is `'ready'`.
  - **Why one writer:** after a selection is cleared the overlay's frames count no mosaic pixels, and that empty histogram replaces the old one by itself, so no reducer needs to clear it. A clear in `selectionReset` or `gpuStatusChanged` would be a second writer (radar: with the de-duplication, a selection clear followed by the same area at the same view would leave it empty for good).
  - **Why de-duplicate:** every pan draws frames; with no mosaic, each 4 Hz readback is the same empty histogram, and each put re-runs every selector.
- **C9. The overlay tint colours have one home, a TS constant mirrored into WESL; the panel reads them through a custom property.** `CLIP_TINTS` in `utils/mosaic/histogram/histogram.constants.ts`; the parity test pins the WESL mirror; the pressed triangle's ring takes `--clip-tint` from it (`cssRgb`), as `FilterCountLegend` takes its swatch. `tokens.css` gets the three channel colours.
  - **Why:** the shader cannot read CSS, so a token would be a second home for the same colour (owner ruling 1).
- **C10. The count and the readback run from the frame loop's tick, not from `draw`.** `draw` marks a frame drawn; each tick `poll`s, which, when a drawn frame is unread, at least 250 ms have passed and no map is pending, clears the bins, runs the count pass, copies and maps.
  - **Why:** the last frame of a pan usually lands inside the 250 ms gate; counting only from `draw` would leave it uncounted until the next redraw, so a still view would show a stale histogram. The display target, the blurred targets and the display row keep the drawn frame until the next draw, so a later count is still exact.
- **C11. Folder names:** `services/mosaicOverlay/gpu/passes/` (prep 1: every file that builds or encodes a fullscreen pass), `components/viewTools/` (prep 2: the bottom-left view tools), `@types/overlay/histogram/`, `utils/mosaic/histogram/`, `tests/mosaic/histogram/`, `tools/gpuCheck/page/checks/output/`. Each is placed where its parent has room under the 12-entry cap.

## Approaches

1. **Count in the output fragment with atomics; read back one small buffer.** No second pass, but every frame pays, and a flat field sends every pixel of a channel to one word: measured +2.8 / +5.2 ms at fov 0.5°. Rejected by ruling 6.
1. **Recount at readback in a compute pass through the fragment's own colour function, with per-workgroup bins (chosen, ruling 6).** The histogram cannot drift from the picture (one function), contention stays inside a workgroup's shared memory, frames between reads run nothing extra, 770 numbers cross to the CPU.
2. **A compute pass over the canvas texture after the frame.** It would need `TEXTURE_BINDING` or `COPY_SRC` on the canvas (the owner keeps the canvas config), and it would count premultiplied colour, with base-map pixels indistinguishable from dark mosaic pixels once composited. Rejected.
3. **Read the canvas back and count on the CPU.** A CPU pixel loop over millions of pixels, and a full-frame readback. Rejected (anti-goal).

## Design (post-refactor)

### GPU: counting and the clip tint

**The bins buffer (3080 B, the count pass's read_write storage, group 1 binding 0).**

| words | holds |
| --- | --- |
| 0–255 | red: mosaic pixels at each output level 0–255 |
| 256–511 | green, the same |
| 512–767 | blue, the same |
| 768 | pixels with any channel at level 0 |
| 769 | pixels with any channel at level 255 |

Every counted pixel adds 1 to one bin of each channel, so the total is the sum of any channel's 256 bins.

**One colour, two callers.** The fragment's colour maths (chroma, local contrast, finish, white cores, sRGB) moves into `output/colour.wesl::outputColour(pixel, texel, …)`, a plain function taking the rows, textures and sampler as parameters. The output pipeline and the count pipeline share one explicit group-0 layout (`outputGroupLayout`), so one bind group feeds both.

**The output fragment (`output/fragment.wesl`), in order:**
1. The coverage early-return, as today (`d.a <= 0`: Aladin shows through).
2. `out = outputColour(…)`.
3. **New, tint:** when `display.clipInspect` has the shadows bit (1) and any level of `out` is 0, `out` becomes the shadow tint; then, when it has the highlights bit (2) and any level is 255, the highlight tint (C5).
4. The opacity premultiply, as today.

**The count pass (`histogram/compute.wesl`):** 16 × 16 invocations per workgroup over a `HISTOGRAM_TILE_PX`² tile (64, several pixels per invocation); a workgroup array of 770 atomics, zeroed; every pixel in the target and past the coverage test adds its three channel levels and the clip counters there; then each non-zero word is added once to the global bins. Global atomics fall from about five per pixel to at most 770 per tile.

WGSL `round` breaks ties to even; the GPU's float to unorm conversion rounds to nearest. They can only disagree on a value exactly half way between two levels, which the checks avoid. The dispatch covers each target pixel exactly once, so every pixel counts exactly once.

**`Display` row** (144 B, unchanged size): word 34 (byte 136, tail padding today) becomes `clipInspect: u32`, `shadows | highlights << 1`. `packDisplay(display, opacity, inspect, draws)` writes it beside the viewer's opacity (which PR #23 already moved out of the recipe row's inputs); `MosaicDisplay` does not carry it. The byte-layout table in `lib/display.wesl`'s header gains the row, and the struct gains `clipInspect: u32`.

**Mirrored constants** (the level count 256 and the bins layout derived from it: 3 × 256 + 2 words, the clip counters at 3 × 256 and 3 × 256 + 1; the inspect bits 1 and 2; the two tints): `lib/constants.wesl` gains the TS mirrors, each a row in `tests/services/mosaicOverlay/shaderConstants.parity.test.ts`: `HISTOGRAM_LEVELS = 256u`, `HISTOGRAM_WORDS = 770u`, `HISTOGRAM_SHADOWS_WORD = 768u` and `HISTOGRAM_HIGHLIGHTS_WORD = 769u` (from `HISTOGRAM_CLIP_WORDS`), `CLIP_INSPECT_SHADOWS = 1u` and `CLIP_INSPECT_HIGHLIGHTS = 2u` (from `CLIP_INSPECT_BITS`), `CLIP_TINT_SHADOWS = vec3f(0.0, 0.0, 1.0)` and `CLIP_TINT_HIGHLIGHTS = vec3f(1.0, 0.0, 0.0)` (from `CLIP_TINTS`), `HISTOGRAM_TILE_PX = 64u` (the count pass's tile, which the dispatch divides the screen by). Shader-only values (the 255 scale, the workgroup size) stay beside their code.

**Clip tints:** shadows (0, 0, 1), highlights (1, 0, 0), as sRGB output values: Lightroom's blue and red, fully saturated so they never pass for image colour at a glance.

### GPU: readback

`gpu/histogramReadback.ts` owns the bins buffer (`STORAGE | COPY_SRC | COPY_DST`) and one staging buffer (`MAP_READ | COPY_DST`).

```ts
/** The output pass's histogram on its way to the CPU (C10). Its type is `ReturnType<typeof createHistogramReadback>`. */
export function createHistogramReadback(device: GPUDevice): {
    /** The count pass's group 1. */
    readonly bins: GPUBuffer;
    /** After each submitted frame: the screen holds counts not yet read. */
    markDrawn(): void;
    /** Each tick: when a drawn frame is unread, READBACK_INTERVAL_MS (250) has passed and no map is pending,
     *  clears the bins, runs `encodeCount`, copies the bins to the staging buffer, submits and maps it. Never waits. */
    poll(now: number, encodeCount: (encoder: GPUCommandEncoder) => void): void;
    /** Called with each histogram that differs from the last one emitted. */
    subscribe(listener: (histogram: OutputHistogram) => void): () => void;
};
```

The map's resolution copies the words out, unmaps, decodes them with the pure `outputHistogramOf(words)` and emits. A rejected map (a lost device) leaves the readback pending for good: the overlay is gone. `encodeCount` is `createHistogramCount`'s `encode` over the frame's output group and screen size, so the frame loop and gpu-check count the same way.

## GPU checks

New cases in `tools/gpuCheck/page/checks/output/histogramCheck.ts`, through the overlay's own `outputBindGroup`, `encodeOutput`, `createHistogramCount` and `createHistogramReadback` (via `page/harness/output/outputOnto.ts`), onto an 8-bit unorm target:

| check | draws | passes when |
| --- | --- | --- |
| `histogram-known-counts` | an 8 × 8 display target in four 4 × 4 quadrants of known display-linear colour, finish at the identity, opacity 1: black, white, a colour with one channel at 0, and a quadrant at coverage 0 | the readback emits total 48 (the coverage-0 quadrant uncounted), each channel's bins hold 16 at the hand-computed level of each counted quadrant and 0 elsewhere, `clip.shadows` 32 / 48, `clip.highlights` 16 / 48 (exact) |
| `histogram-matches-target` | the same | the target's bytes, counted per channel in the check, equal the bins level for level (exact): the count pass's recount is the fragment's colour |
| `clip-tint-shadows` | the same with `clipInspect` 1 | every pixel with a channel at level 0 reads (0, 0, 255), every other counted pixel its untinted bytes, and the bins are unchanged (counted before the tint) |
| `clip-tint-highlights` | `clipInspect` 2 | every pixel with a channel at 255 reads (255, 0, 0), every other its untinted bytes |
| `clip-tint-both-highlights-win` | `clipInspect` 3 over a pixel at (1, 0, 0) | it reads (255, 0, 0) |
| `histogram-count-cost` | one `poll`'s encoder (clear, count pass, copy) over the `frame-cost` rig's 3456 × 2000 frame | report-only: the read frame's extra GPU time, median of 60 |

The colours are chosen so every channel's level sits at least 0.1 of a level away from a rounding tie (the identity finish moves values by about 1e-4).

The `frame-cost` check runs on `main` and on the branch at its existing views; the PR records both medians, which must agree within noise (frames between reads run no count). Its 512² flat chunks are the counting's worst case: every pixel of a channel lands in one bin, so `histogram-count-cost` runs over the same rig.

## Costs

- **Counting:** nothing on frames that are not read. A read frame adds one compute pass that recomputes the output colour per pixel (about an output pass) plus workgroup atomics; reported by `histogram-count-cost`, at most 4 times a second.
- **Readback:** one 3080 B copy and map at most 4 times a second, only after a drawn frame; nothing while the view is still.
- **Store:** at most 4 puts a second while the histogram changes, none while it does not (C8).

## Risks

- **Atomic contention cost more than the budget** in the output fragment (+2.8 / +5.2 ms at fov 0.5°, measured): resolved by ruling 6's count pass. Left: a read frame can hitch on a slow GPU, as it carries a second colour pass; `histogram-count-cost` shows its size, and the 250 ms cadence bounds how often.
- **The two callers of `outputColour` could compile apart** (a compute stage and a fragment stage, fast-math either way) and disagree on a level at a rounding tie. `histogram-matches-target` holds them to the same bytes on colours away from ties; a tie moves one pixel one bin.
- **Blue on the dark panel** is under 3 : 1 as a pure primary (WCAG 1.4.11). The composite area carries the reading and the triangles carry the warning; if the owner wants it lifted, the channel tokens stop summing to a neutral grey.

## Ground preparation

**Method:** refactor-ground, signed off by the owner before this spec. The WESL migration (its own plan, landed in `9aa0bb5`) was ground too, but not this feature's prep.

**Data delta.**

| Contract | Change | Kind |
| --- | --- | --- |
| `MosaicOverlay` | `+ setInspect`, `+ subscribe` | growth |
| `Display` row | word 34 (byte 136) tail padding → `clipInspect: u32`; size stays 144 B | growth |
| Output pass bindings | `'auto'` → `outputGroupLayout`, shared with the count pipeline | changed |
| `outputBindGroup` | built against that layout instead of the pipeline's | changed |
| Count pass | new compute pipeline, group 1 the bins | growth |
| `packDisplay` | `(display, opacity, draws)` → `(display, opacity, inspect, draws)` | changed |
| `OverlayState` | `+ inspect` | growth |
| `MosaicState` | `+ histogram`, `+ clipInspect`, `+ clipPreview` | growth |
| New types | `RgbChannel`, `ClipSide`, `ClipInspect`, `OutputHistogram` | growth |
| Tokens | `+ --color-histogram-red`, `-green`, `-blue` | growth |

**Verdict per touchpoint.**

| Touchpoint | Verdict |
| --- | --- |
| `services/mosaicOverlay/gpu/` | **blocker today:** 12 entries, the cap; the readback is a 13th → **prep 1** |
| `frameLoop.ts` | **blocker today:** 238 of 250 lines; the readback, the bins and the inspect add about 6 → **prep 1** (`encodeOutput` takes the tail; it is also where the clear goes, so gpu-check's harness and the loop share it) |
| `components/` | **blocker today:** 12 entries; the histogram is a 13th → **prep 2** |
| output fragment | changed: the colour maths moves to `outputColour`; growth: the tint before the premultiply |
| `packDisplay`, `Display` | growth into padding; no layout move |
| `createMosaicOverlay` | growth: two methods, one readback |
| `mosaicSlice`, `mosaicSaga` | growth: three reducers, two forks |
| gpu-check harness (`outputOnto`, `chromaOutput`, `frameRig`) | changed: they build the output pipeline and group against the shared layout; `outputOnto` returns its bind group |
| `App.tsx` | growth: one container |

**Prep commits, in order, no behaviour change:**
1. **Pass builders into `gpu/passes/`; the output pass into `encodeOutput`.** `blurPasses`, `createAnchorPass`, `createChromaPasses`, `fullscreenPass`, `encodeFullscreen`, `outputBindGroup` move to `gpu/passes/`; `encodeOutput(encoder, blurs, output)` takes `frameLoop`'s last fullscreen sequence (the base view's blur when drawn, the chroma blurs that run, the fill, the output pass); gpu-check's `outputOnto` calls it too. **Proof:** typecheck, the suite (folder size included), `gpu-check` unchanged.
2. **`components/viewTools/`** holds `DebugToolbar/` and `FilterCountLegend/` (moves, imports rewritten). **Proof:** typecheck, the suite, the app unchanged.

**Growth, in one line:** `outputColour` · the count pass with its bins and two clip counters · the tint · `clipInspect` in row 34 · `histogramReadback` · `outputHistogramOf` · `setInspect`, `subscribe` · three reducers, two sagas · `binHeights`, `histogramPaths`, `clipShare`, `clippedChannels`, `selectShownClip` · `OutputHistogram`, `HistogramChart`, `ClipToggle`, the container · three tokens · six gpu-check cases.

**Left alone:**
- `selectionReset`'s keep list of session-scoped fields (`stats`, `sigmas`, `gpu`, now `histogram`, `clipInspect`) grows with each one: backlog, not this work.

**Adjacent findings (backlog, not in this work):**
- `selectMosaicDrawing` is true while the GPU is missing; panels gated on it must also cope with no overlay. The histogram does (C8: no histogram, no panel); any later panel should check it the same way.

## Tasks (for the plan)

1. Prep: `gpu/passes/` and `encodeOutput`.
2. Prep: `components/viewTools/`.
3. Types, constants, tokens.
4. The count pass and the tint, through the shared `outputColour`; `Display` row 34; `packDisplay`'s inspect.
5. The readback and the overlay's `setInspect` and `subscribe`.
6. The store: state, reducers, selectors, sagas.
7. The panel: chart, toggles, container, `App.tsx`.
8. gpu-check cases and frame cost.

## Radar

The run over this spec and the plan is recorded at the end of the plan. It fixed three knots (a second writer of `histogram`, the bins layout as three literals, the chart width as a second 256), kept three with their reasons (C5's precedence, the hover reset, `clipInspect` in the display row) and named one pre-existing knot this work deepens (`selectionReset`'s keep list, left alone). The owner's rulings then dropped `channelClip`, which the radar had flagged as derivable from `bins`.
