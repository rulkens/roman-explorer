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
- **owner (contracts, signed off):** `MosaicOverlay` gains `setInspect` and `subscribe`; `Display` row 34 (tail padding) becomes `clipInspect` (0 off, 1 shadows, 2 highlights, 3 both), packed by `packDisplay` from a second input beside `MosaicDisplay`; the overlay is view Intent in `store/mosaic` (`clipInspectSet`); `output` counts with `atomicAdd` into 3 × 256 u32 bins after the coverage early-return; readback through one staging buffer, about 4 Hz, only after a drawn frame; `followHistogramSaga` puts `histogramMeasured`; an SVG component in the FilterChart style; R, G, B and clip tokens in `tokens.css` (see C9 for the clip tokens); the canvas config stays as it is.
- **owner (ground, signed off):** prep 1 groups the pass builders in `services/mosaicOverlay/gpu/` into a subfolder and extracts the output pass from `frameLoop.ts` into `encodeOutput`; prep 2 adds a group folder in `components/` for the bottom-left view tools. Prep commits first, same PR.
- **owner (rulings on the draft, 2026-12-15):** (1) `CLIP_TINTS` is one TS constant, mirrored into WESL as a const with a parity row; `tokens.css` gets R, G and B only (C9). (2) The clip % counts pixels with any channel clipped, with the two extra counters; the triangle's tint comes from the per-channel end bins (C4). (3) `clipPreviewSet` is accepted; the shader reads one derived value, a selector's `preview ?? inspect`, so neither field mirrors the other (C7). (4) `channelClip` is dropped: per-channel clip is derived from each channel's level 0 and level 255 bins; only the two any-channel counters are new data. (5) A `frame-cost` above +1 ms stops the counting task and reports to the coordinator.
- **coordinator (2026-12-15):** the WESL migration lands first (landed: `9aa0bb5`). The counting and the clip tint go in the output pass's `fragment.wesl`; any shared constant is hand-mirrored with a parity row, never injected from TS; no declared WGSL name of 2 characters or fewer.

## Calls made

- **C1. The bins are the 8-bit output levels, and "clipped" means the end levels.** A channel's level is `round(clamp(c, 0, 1) × 255)` of the sRGB-encoded colour the output writes (before the opacity premultiply, C3). Level 0 is a crushed black, level 255 a blown white.
  - **Why:** the canvas is 8-bit unorm (`initGpu` configures the preferred format), so the 256 bins are exactly the 256 levels on screen. A pixel at level 255 shows no detail whatever made it white: the pipeline's hue-keeping `fitUnit`, a white core, or a value within half a level of 1. Counting end bins needs no counters for exact zeros and ones.
  - **Rejected, ≤ 0 / ≥ 1 before a clamp:** there is no final clamp to test before. `finish` ends in `fitUnit(max(…, 0))`, so every channel is already in [0, 1], and the encode's `1.055 · 1 − 0.055` is not exactly 1 in f32: a "≥ 1" test on the encoded value misses blown pixels by one ulp. Testing the linear value instead would count a different colour from the one on screen.
- **C2. Whole pixels, not coverage-weighted.** Every pixel past the coverage early-return adds 1.
  - **Why:** the output draws a pixel at full strength whatever its colour coverage (`d.a` steers the hue fill, not the alpha), so a sliver pixel is as visible as any other. Weighting would also need float atomics, which WGSL does not have.
- **C3. The counted colour is the picture's, before the opacity premultiply and before the clip tint.**
  - **Why:** opacity blends the mosaic over Aladin; it is not part of the picture, so moving the opacity slider leaves the histogram still. The tint is a view on the picture, so turning the overlay on never changes the counts it shows.
- **C4. A pixel is clipped at an end when any of its channels sits at that end's level.** The % beside a triangle is the share of mosaic pixels clipped at that end, and the overlay paints exactly those pixels. Two counters beyond the bins hold them (words 768, 769). The triangle's tint shows which channels clip, from the bins' end levels.
  - **Why:** one rule makes the three signals agree: a triangle is lit if and only if its % is above 0 if and only if the overlay paints something. Per-channel counts alone cannot give the any-channel share (it is a union), so the % would disagree with the overlay.
  - **Price:** two conditional `atomicAdd`s, only on clipped pixels.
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
- **C10. The readback runs from the frame loop's tick, not from `draw`.** `draw` clears and counts (it marks a frame drawn); each tick `poll`s, which copies and maps when a drawn frame is unread, at least 250 ms have passed and no map is pending.
  - **Why:** the last frame of a pan usually lands inside the 250 ms gate; reading only from `draw` would leave its histogram unread until the next redraw, so a still view would show a stale histogram. The bins keep the last drawn frame's counts until the next draw clears them, so a later copy is still exact.
- **C11. Folder names:** `services/mosaicOverlay/gpu/passes/` (prep 1: every file that builds or encodes a fullscreen pass), `components/viewTools/` (prep 2: the bottom-left view tools), `@types/overlay/histogram/`, `utils/mosaic/histogram/`, `tests/mosaic/histogram/`, `tools/gpuCheck/page/checks/output/`. Each is placed where its parent has room under the 12-entry cap.

## Approaches

1. **Count in the output fragment with atomics; read back one small buffer (chosen).** The colour is counted where it is made, so the histogram cannot drift from the picture; no second pass, no canvas change, 770 numbers cross to the CPU.
2. **A compute pass over the canvas texture after the frame.** It would need `TEXTURE_BINDING` or `COPY_SRC` on the canvas (the owner keeps the canvas config), and it would count premultiplied colour, with base-map pixels indistinguishable from dark mosaic pixels once composited. Rejected.
3. **Read the canvas back and count on the CPU.** A CPU pixel loop over millions of pixels, and a full-frame readback. Rejected (anti-goal).

## Design (post-refactor)

### GPU: counting and the clip tint

**The bins buffer (3080 B, a read_write storage binding of the output pass, binding 10).**

| words | holds |
| --- | --- |
| 0–255 | red: mosaic pixels at each output level 0–255 |
| 256–511 | green, the same |
| 512–767 | blue, the same |
| 768 | pixels with any channel at level 0 |
| 769 | pixels with any channel at level 255 |

Every counted pixel adds 1 to one bin of each channel, so the total is the sum of any channel's 256 bins.

**The output fragment (`output/fragment.wesl`), in order:**
1. The coverage early-return, as today (`d.a <= 0`: Aladin shows through, nothing is counted).
2. The colour, as today, up to the encoded `out` (chroma, local contrast, finish, white cores, sRGB).
3. **New, count:** the levels of `out`; three `atomicAdd`s into the channel bins; one more into word 768 when any level is 0, and into 769 when any is 255.
4. **New, tint:** when `display.clipInspect` has the shadows bit (1) and any level is 0, `out` becomes the shadow tint; then, when it has the highlights bit (2) and any level is 255, the highlight tint (C5).
5. The opacity premultiply, as today.

WGSL `round` breaks ties to even; the GPU's float to unorm conversion rounds to nearest. They can only disagree on a value exactly half way between two levels, which the checks avoid. Helper invocations perform no atomics, and the fullscreen triangle covers each pixel once, so every pixel counts exactly once.

**`Display` row** (144 B, unchanged size): word 34 (byte 136, tail padding today) becomes `clipInspect: u32`, `shadows | highlights << 1`. `packDisplay(display, opacity, inspect, draws)` writes it beside the viewer's opacity (which PR #23 already moved out of the recipe row's inputs); `MosaicDisplay` does not carry it. The byte-layout table in `lib/display.wesl`'s header gains the row, and the struct gains `clipInspect: u32`.

**Mirrored constants** (the level count 256 and the bins layout derived from it: 3 × 256 + 2 words, the clip counters at 3 × 256 and 3 × 256 + 1; the inspect bits 1 and 2; the two tints): `lib/constants.wesl` gains the TS mirrors, each a row in `tests/services/mosaicOverlay/shaderConstants.parity.test.ts`: `HISTOGRAM_LEVELS = 256u`, `HISTOGRAM_WORDS = 770u`, `HISTOGRAM_SHADOWS_WORD = 768u` and `HISTOGRAM_HIGHLIGHTS_WORD = 769u` (from `HISTOGRAM_CLIP_WORDS`), `CLIP_INSPECT_SHADOWS = 1u` and `CLIP_INSPECT_HIGHLIGHTS = 2u` (from `CLIP_INSPECT_BITS`), `CLIP_TINT_SHADOWS = vec3f(0.0, 0.0, 1.0)` and `CLIP_TINT_HIGHLIGHTS = vec3f(1.0, 0.0, 0.0)` (from `CLIP_TINTS`). Shader-only values (the 255 scale) stay beside their code.

**Clip tints:** shadows (0, 0, 1), highlights (1, 0, 0), as sRGB output values: Lightroom's blue and red, fully saturated so they never pass for image colour at a glance.

### GPU: readback

`gpu/histogramReadback.ts` owns the bins buffer (`STORAGE | COPY_SRC | COPY_DST`) and one staging buffer (`MAP_READ | COPY_DST`).

```ts
/** The output pass's histogram on its way to the CPU (C10). Its type is `ReturnType<typeof createHistogramReadback>`. */
export function createHistogramReadback(device: GPUDevice): {
    /** The output pass's binding 10. */
    readonly bins: GPUBuffer;
    /** Encodes the bins' clear before the output pass counts into them, and marks a frame drawn. */
    clear(encoder: GPUCommandEncoder): void;
    /** Each tick: when a drawn frame is unread, READBACK_INTERVAL_MS (250) has passed and no map is pending,
     *  copies the bins to the staging buffer, submits and maps it. Never waits. */
    poll(now: number): void;
    /** Called with each histogram that differs from the last one emitted. */
    subscribe(listener: (histogram: OutputHistogram) => void): () => void;
};
```

The map's resolution copies the words out, unmaps, decodes them with the pure `outputHistogramOf(words)` and emits. A rejected map (a lost device) leaves the readback pending for good: the overlay is gone.

`encodeOutput(encoder, blurs, output, readback)` (prep 1 creates it without `readback`) calls `readback.clear` before the output pass, so the frame loop and gpu-check clear and count the same way.

### The overlay's API

```ts
export type MosaicOverlay = {
    // … as today, plus:
    /** Draws the clip overlay for the shown sides; a redraw, no upload. */
    setInspect(inspect: ClipInspect): void;
    /** The output histogram, at most about 4 Hz and only when it changed; returns the unsubscribe. */
    subscribe(listener: (histogram: OutputHistogram) => void): () => void;
};
```

`OverlayState` gains `inspect: ClipInspect` (initially `CLIP_INSPECT_OFF`). `setInspect` sets it and marks the state dirty; the frame loop hands it to `packDisplay`.

### Types (`@types/overlay/histogram/`)

```ts
/** One colour channel of the output, in the histogram's draw order. */
export type RgbChannel = 'red' | 'green' | 'blue';
/** An end of the output's range: shadows at level 0, highlights at level 255. */
export type ClipSide = 'shadows' | 'highlights';
/** Which clip overlays draw: blue over crushed blacks, red over blown whites. */
export type ClipInspect = Readonly<Record<ClipSide, boolean>>;
/** The mosaic pixels on screen by 8-bit output level, as plain arrays (the store's serializability check). */
export type OutputHistogram = {
    /** 256 counts per channel, level 0 to 255. */
    readonly bins: Readonly<Record<RgbChannel, readonly number[]>>;
    /** Mosaic pixels counted; 0 when none is on screen. */
    readonly total: number;
    /** Share of `total` with any channel at each end: the % beside the triangle, the pixels the overlay paints. */
    readonly clip: Readonly<Record<ClipSide, number>>;
};
/** The histogram chart's fixed dimensions, in viewBox units: one unit per output level across. */
export type HistogramGeometry = { readonly width: number; readonly height: number };
// HISTOGRAM_GEOMETRY.width is HISTOGRAM_LEVELS, referenced, not a second 256.
```

Shares are 0, never NaN, when `total` is 0.

### Store (`store/mosaic`)

| | |
| --- | --- |
| `MosaicState` | `+ histogram: OutputHistogram \| null`, `+ clipInspect: ClipInspect`, `+ clipPreview: ClipSide \| null` |
| `histogramMeasured(OutputHistogram)` | sets `histogram` |
| `clipInspectSet(ClipInspect)` | sets `clipInspect` |
| `clipPreviewSet(ClipSide \| null)` | sets `clipPreview` |
| `selectionReset` (capped, cleared) | keeps `histogram` and `clipInspect` beside `stats`, `sigmas`, `gpu`; resets `clipPreview` (the panel unmounts under the pointer, so no pointer-leave will come) |
| selectors | `+ selectOutputHistogram` (null unless `gpu` is `'ready'`: a lost device has no output), `+ selectClipInspect`, `+ selectShownClip` (`clipPreview ?? clipInspect`, a fresh object while hovering, so for the saga only). Six is past the five `selectors.ts` may hold, so the slice's selectors move to `store/mosaic/selectors/`, one per file. |

**Sagas**, forked by `mosaicSaga` beside `followDisplaySaga` (`store/mosaic/mosaicSaga/`):
- `followHistogramSaga`: for each overlay lifetime (re-read from the context on every `gpuStatusChanged`, which `SkyViewContainer` dispatches right after it sets or nulls the context), wraps `overlay.subscribe` in an `eventChannel` with a sliding buffer of 1 (only the latest histogram matters) and puts `histogramMeasured`; the channel closes when the lifetime ends. Precedents: `skyEventsSaga`, `followBuildsSaga`.
- `followClipInspectSaga`: on every action in `CLIP_WRITERS` (`clipInspectSet`, `clipPreviewSet`, `mosaicCapped`, `mosaicCleared`: everything that writes the two clip fields), reads the overlay from the context per action and calls `setInspect` with `selectShownClip`.

### UI (`components/viewTools/OutputHistogram/`)

**Person and job:** as a visitor tuning a field's look, I need to see the finished picture's tones and where it clips, so that I can set the look without losing faint dust or star cores.

**Place:** the bottom-left column (`App.tsx`), above Debug, then the filter-count legend. The column is passive (pointer events reach the sky); the panel takes them back, as Debug does.

**Layouts considered:**
1. Triangles overlaid on the chart's top corners, the % under each (Lightroom's own). The triangles cover the very bins a person is looking at (the end spikes), and a 24 px target would hide a tenth of the chart.
2. **A row above the chart: the black triangle and its % at the left, the % and the white triangle at the right (chosen).** Top-left and top-right of the histogram, as ruled, with nothing covering the data and full-size targets.
3. Triangles under the chart, beside the axis ends. Reads as an axis legend, not as a warning; the eye meets the chart first and the warning last.

**Structure:** a panel holding one collapsible section, title "Histogram", open by default. Inside: the clip row (`ClipToggle` for blacks, `ClipToggle` for whites), then `HistogramChart` (an SVG at the panel's content width).

**HistogramChart:** viewBox `0 0 256 HEIGHT` (`HISTOGRAM_GEOMETRY`); three area paths, one per channel, each filled with its token (`--color-histogram-red`, `-green`, `-blue`, pure primaries at the same intensity so all three sum to a neutral grey), `mix-blend-mode: screen`, the SVG `isolation: isolate` so the channels blend with each other and not with the glass. Heights from the pure `binHeights(histogram)` (C6), paths from the pure `histogramPaths(heights, geometry)`. `role="img"`, `aria-label` "Histogram of the mosaic on screen". No axes, no grid lines.

**ClipToggle:** a `<button aria-pressed>` holding a small triangle (pointing into its corner) and a dim word with a figure: "Blacks 0.4 %", "Whites 1.2 %" (`tabular-nums`). The triangle is three stacked triangles in the channel tokens, `screen`-blended, each shown when that channel clips at that end (its level 0 or level 255 bin is above 0, `clippedChannels`), so two channels read as their mix and three as white; with nothing clipped it is a dim outline. Pressed: a filled plate (`--surface-control-active`) and a ring in its overlay colour (`--clip-tint`, C9), so the state is shape, fill and colour. Accessible name: "Clipped blacks" / "Clipped whites" (constant, so a screen reader is not re-told the figure 4 times a second). The figure is from the pure `clipShare(share)`: "0 %" at none, "<0.1 %" under a tenth of a percent, else one decimal ("1.2 %", "100.0 %"); a no-break space before the sign.

**Actions and keys:**
- Click (or Enter, Space) a triangle → its overlay pins on the image and the button shows pressed → click again unpins.
- Hover a triangle (pointer only) → its overlay alone shows while pointed at → leaving restores the pins. Focus does not preview: a click focuses the button, and a focus preview would hide the unpin.
- Escape inside the open section closes it (`CollapsibleSection`), focus to its header.
- No shortcut (non-goal); nothing to print.

**States:**

| state | shows |
| --- | --- |
| no mosaic drawing (`!selectMosaicDrawing`) | no panel |
| drawing, no histogram yet (`histogram` null: the first readback, under 250 ms, or no WebGPU) | no panel; under 1 s, so no spinner (ui-ux, Interaction 2) |
| drawing, no mosaic pixels on screen (`total` 0: panned away, or tiles still on the way) | the chart's place holds "No mosaic pixels on screen"; both toggles disabled with "—" in place of the figure, a pinned one still shown pressed |
| ideal | the three channels, both toggles with their figure and tint |
| partial (tiles streaming) | the histogram of what is drawn, updating as tiles land |
| clip pinned | the button pressed, the tint on the image |
| collapsed | the section header alone; a pinned overlay stays on the image, which shows it, and opening the section shows the pressed button |
| GPU lost | `selectOutputHistogram` is null, so no panel; the area panel already reports the lost GPU |
| shortest / longest figure | "0 %" / "100.0 %"; the toggle's width holds "100.0 %" without reflow (a fixed-width figure, `tabular-nums`) |

**Must not cover:** the search box, the area panel, the filter-count legend, Debug, Aladin's own controls.

**Widths:** at 1728 the panel is `--panel-width` wide in the column. At 400 it is the same width (300 px fits in 400 less two corner offsets); the area panel moves to the top at ≤ 640 px with at most 40 vh, and the column (histogram, legend, Debug when open) sits under it with room on a 700 px tall phone. Touch: tap toggles a pin; the targets are at least 24 × 24 px with that much space between. No hover preview on touch.

**Motion:** none. The chart updates 4 times a second while the view moves; a transition there would be motion on an action repeated many times a minute.

**Copy:** "Histogram"; "Blacks", "Whites"; "Clipped blacks", "Clipped whites"; "No mosaic pixels on screen". Sentence case, no full stops.

## GPU checks

New cases in `tools/gpuCheck/page/checks/output/histogramCheck.ts`, through the overlay's own `outputBindGroup`, `encodeOutput` and `createHistogramReadback` (via `page/harness/output/outputOnto.ts`), onto an 8-bit unorm target:

| check | draws | passes when |
| --- | --- | --- |
| `histogram-known-counts` | an 8 × 8 display target in four 4 × 4 quadrants of known display-linear colour, finish at the identity, opacity 1: black, white, a colour with one channel at 0, and a quadrant at coverage 0 | the readback emits total 48 (the coverage-0 quadrant uncounted), each channel's bins hold 16 at the hand-computed level of each counted quadrant and 0 elsewhere, `clip.shadows` 32 / 48, `clip.highlights` 16 / 48 (exact) |
| `histogram-matches-target` | the same | the target's bytes, counted per channel in the check, equal the bins level for level (exact) |
| `clip-tint-shadows` | the same with `clipInspect` 1 | every pixel with a channel at level 0 reads (0, 0, 255), every other counted pixel its untinted bytes, and the bins are unchanged (counted before the tint) |
| `clip-tint-highlights` | `clipInspect` 2 | every pixel with a channel at 255 reads (255, 0, 0), every other its untinted bytes |
| `clip-tint-both-highlights-win` | `clipInspect` 3 over a pixel at (1, 0, 0) | it reads (255, 0, 0) |

The colours are chosen so every channel's level sits at least 0.1 of a level away from a rounding tie (the identity finish moves values by about 1e-4).

The `frame-cost` check runs on `main` and on the branch at its existing views; the PR records both medians. Its 512² flat chunks are the counting's worst case: every pixel of a channel lands in one bin, so every `atomicAdd` contends.

## Costs

- **Counting:** three `atomicAdd`s per mosaic pixel, two more on clipped pixels. Worst case is a flat field (every pixel in one bin per channel, full contention). Budget: +1 ms at 3456 × 2000 device px against `main`'s `frame-cost`.
- **Readback:** one 3080 B copy and map at most 4 times a second, only after a drawn frame; nothing while the view is still.
- **Store:** at most 4 puts a second while the histogram changes, none while it does not (C8).

## Risks

- **Atomic contention costs more than the budget** on a dark, flat sky. If `frame-cost` shows over +1 ms, count only on frames whose histogram will be read: a count word in the display row's last pad slot (byte 140), written by the frame loop from the readback's `due`. That is a change of contract, so it comes back to the owner with the numbers rather than being built ahead.
- **Blue on the dark panel** is under 3 : 1 as a pure primary (WCAG 1.4.11). The composite area carries the reading and the triangles carry the warning; if the owner wants it lifted, the channel tokens stop summing to a neutral grey.

## Ground preparation

**Method:** refactor-ground, signed off by the owner before this spec. The WESL migration (its own plan, landed in `9aa0bb5`) was ground too, but not this feature's prep.

**Data delta.**

| Contract | Change | Kind |
| --- | --- | --- |
| `MosaicOverlay` | `+ setInspect`, `+ subscribe` | growth |
| `Display` row | word 34 (byte 136) tail padding → `clipInspect: u32`; size stays 144 B | growth |
| Output pass bindings | `+ binding 10`, the bins (read_write storage) | growth |
| `outputBindGroup` | `+ bins: GPUBuffer` | growth |
| `packDisplay` | `(display, opacity, draws)` → `(display, opacity, inspect, draws)` | changed |
| `OverlayState` | `+ inspect` | growth |
| `MosaicState` | `+ histogram`, `+ clipInspect`, `+ clipPreview` | growth |
| New types | `RgbChannel`, `ClipSide`, `ClipInspect`, `OutputHistogram`, `HistogramGeometry` | growth |
| Tokens | `+ --color-histogram-red`, `-green`, `-blue` | growth |

**Verdict per touchpoint.**

| Touchpoint | Verdict |
| --- | --- |
| `services/mosaicOverlay/gpu/` | **blocker today:** 12 entries, the cap; the readback is a 13th → **prep 1** |
| `frameLoop.ts` | **blocker today:** 238 of 250 lines; the readback, the bins and the inspect add about 6 → **prep 1** (`encodeOutput` takes the tail; it is also where the clear goes, so gpu-check's harness and the loop share it) |
| `components/` | **blocker today:** 12 entries; the histogram is a 13th → **prep 2** |
| output fragment | growth: two steps after the colour, before the premultiply |
| `packDisplay`, `Display` | growth into padding; no layout move |
| `createMosaicOverlay` | growth: two methods, one readback |
| `mosaicSlice`, `mosaicSaga` | growth: three reducers, two forks |
| gpu-check harness (`outputOnto`, `chromaOutput`, `frameRig`) | changed: they build the output bind group, so they gain the bins; `outputOnto` returns its readback |
| `App.tsx` | growth: one container |

**Prep commits, in order, no behaviour change:**
1. **Pass builders into `gpu/passes/`; the output pass into `encodeOutput`.** `blurPasses`, `createAnchorPass`, `createChromaPasses`, `fullscreenPass`, `encodeFullscreen`, `outputBindGroup` move to `gpu/passes/`; `encodeOutput(encoder, blurs, output)` takes `frameLoop`'s last fullscreen sequence (the base view's blur when drawn, the chroma blurs that run, the fill, the output pass); gpu-check's `outputOnto` calls it too. **Proof:** typecheck, the suite (folder size included), `gpu-check` unchanged.
2. **`components/viewTools/`** holds `DebugToolbar/` and `FilterCountLegend/` (moves, imports rewritten). **Proof:** typecheck, the suite, the app unchanged.

**Growth, in one line:** the bins and two clip counters in the output fragment · the tint · `clipInspect` in row 34 · `histogramReadback` · `outputHistogramOf` · `setInspect`, `subscribe` · three reducers, two sagas · `binHeights`, `histogramPaths`, `clipShare`, `clippedChannels`, `selectShownClip` · `OutputHistogram`, `HistogramChart`, `ClipToggle`, the container · three tokens · five gpu-check cases.

**Left alone:**
- `selectionReset`'s keep list of session-scoped fields (`stats`, `sigmas`, `gpu`, now `histogram`, `clipInspect`) grows with each one: backlog, not this work.

**Adjacent findings (backlog, not in this work):**
- `selectMosaicDrawing` is true while the GPU is missing; panels gated on it must also cope with no overlay. The histogram does (C8: no histogram, no panel); any later panel should check it the same way.

## Tasks (for the plan)

1. Prep: `gpu/passes/` and `encodeOutput`.
2. Prep: `components/viewTools/`.
3. Types, constants, tokens.
4. The output fragment counts and tints; `Display` row 34; `packDisplay`'s inspect.
5. The readback and the overlay's `setInspect` and `subscribe`.
6. The store: state, reducers, selectors, sagas.
7. The panel: chart, toggles, container, `App.tsx`.
8. gpu-check cases and frame cost.

## Radar

The run over this spec and the plan is recorded at the end of the plan. It fixed three knots (a second writer of `histogram`, the bins layout as three literals, the chart width as a second 256), kept three with their reasons (C5's precedence, the hover reset, `clipInspect` in the display row) and named one pre-existing knot this work deepens (`selectionReset`'s keep list, left alone). The owner's rulings then dropped `channelClip`, which the radar had flagged as derivable from `bins`.
