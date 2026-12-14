# Output histogram Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: `superpowers:subagent-driven-development`, under [`sdd-execution.md`](../conventions/sdd-execution.md) (decided; no other method). Steps use checkbox syntax. Written per [`plan-style.md`](../conventions/plan-style.md): contract code yes, implementation code no.

**Goal:** a Lightroom-style histogram of the mosaic on screen, counted from the exact finished output colour, in a collapsible panel above Debug; black and white clip triangles with the share of clipped pixels; a clip overlay on the image, pinned by click and previewed by hover.

**Architecture:** the output fragment counts its own encoded colour into a 770-word storage buffer (3 × 256 level bins and two clip counters) after the coverage early-return, then tints clipped pixels when `Display.clipInspect` asks. A readback module clears the bins each drawn frame and, from the frame loop's tick, copies them to one staging buffer and maps it at most every 250 ms, never waiting. The overlay emits plain `OutputHistogram` objects to `subscribe` listeners; `followHistogramSaga` puts them in `store/mosaic`. The clip overlay is view Intent in `store/mosaic` (pins and hover), sent to the overlay's `setInspect` by `followClipInspectSaga`. An SVG panel in the FilterChart style draws it.

**Tech stack:** present only (TS, React, Redux Toolkit, redux-saga, vitest, WebGPU, WESL after the migration, Playwright via `tools/shot/launchGpuChromium.ts`). No new dependency.

**Spec:** [`../specs/2026-12-15-output-histogram-design.md`](../specs/2026-12-15-output-histogram-design.md). Its "Ground preparation" section lists prep 1 and 2 (Tasks 1 and 2 here), each its own commit, before the feature. Its "Calls made" C1–C11 carry the reasons; this plan carries the values.

## Global constraints

- **Shaders are WESL** (landed in `9aa0bb5`). Any task that edits a `.wesl` file **invokes the `wesl-shaders` skill first** (`.claude/skills/wesl-shaders/SKILL.md`). Its rules that bite here: imports at the top of the file, prefix `package::`, the last path segment names a symbol; `lib/` and `output/clip.wesl` hold plain functions with no bindings (an atomic buffer cannot be passed to a function, so the `atomicAdd`s stay in `output/fragment.wesl`); no declared name of 2 characters or fewer (`tests/conventions/weslNames.test.ts`); no TS value injected into a shader: every TS-owned constant is mirrored under its TS name in `lib/constants.wesl` with a row in `tests/services/mosaicOverlay/shaderConstants.parity.test.ts`, and shader-only constants stay beside their code; **every GPU resource gets a `label:`** in kebab-case `<pass>-<role>` (`output-histogram-bins`; tools prefix `gpucheck-`). A clean `tsc` proves nothing for a shader: the link fails only at module creation, so `gpu-check` is the gate. `file:line` citations are as of `9aa0bb5`.
- `type` aliases, never `interface`. No barrels. One symbol per file in `utils/` and `@types/`. Constants in `<thing>.constants.ts`. Every new exported type gets its multi-line doc comment ([`comments.md`](../conventions/comments.md)). Store layout per `.claude/rules/store-layout.md`.
- **Folder cap 12.** Full today, add nothing to them: `src/@types/`, `src/utils/`, `@types/store/`, `@types/mosaic/`, `utils/display/`, `tests/sagas/`, `tools/gpuCheck/page/checks/frame/`. After this plan these sit at exactly 12: `components/containers/`, `@types/overlay/`, `tools/gpuCheck/@types/`. `services/mosaicOverlay/@types/` holds 11 and gains nothing (the readback's type is `ReturnType<typeof createHistogramReadback>`, as `createTextures`' is).
- **`frameLoop.ts` (238 lines) stays under 250.** Task 1 takes its tail into `encodeOutput`; Task 6 adds only call sites.
- **Byte layouts live in one place:** the `Display` row's table in `shaders/lib/display.wesl`'s header; the output pass's binding numbers in `shaders/output/fragment.wesl` (its header names `outputBindGroup` as the other side). Task 5 adds row 34 and binding 10 there in the same commit, and `packDisplay.test.ts` pins the word the shader reads.
- Tests per [`testing.md`](../conventions/testing.md): hand-computed expectations, no restated constants, no mirrors. Explorer tests in `packages/explorer/tests/<area>/`; run one file with `npx vitest run <path>`. No DOM test environment: components are checked in the browser.
- **GPU proof.** `npm run gpu-check -- --url http://[::1]:<port>` is the shaders' test (`tools/gpuCheck/README.md`); a new case goes into the README's table in the same commit. It needs the dev server and a GPU. Leave the dev server running. Browser checks run headless with GPU Chromium and log the renderer.
- Read [`ui-ux.md`](../conventions/ui-ux.md) before Task 8, and load the `create-component` skill before touching any `components/` file (Tasks 2 and 8).
- **Every task's last step:** `npm run typecheck`, the targeted tests and `npx prettier --check .` are clean, then commit. Never `--no-verify`; no Co-Authored-By trailer or generated-with footer.

## File map

```
packages/shared/src/styles/tokens.css                                   (modify: channel colours)
packages/explorer/src/
  App.tsx                                                               (modify: imports, the container)
  @types/overlay/MosaicOverlay.ts                                       (modify)
  @types/overlay/histogram/{RgbChannel,ClipSide,ClipInspect,OutputHistogram,HistogramGeometry}.ts (new)
  @types/store/MosaicState.ts                                           (modify)
  utils/mosaic/histogram/{binHeights,histogramPaths,clipShare,clippedChannels}.ts, histogram.constants.ts (new)
  store/mosaic/{actions,mosaicSlice,mosaic.constants,mosaicSaga,mosaicSaga.constants}.ts (modify)
  store/mosaic/selectors.ts → store/mosaic/selectors/<one per file>.ts (moved, Task 7)
  store/mosaic/mosaicSaga/{followHistogramSaga,followClipInspectSaga}.ts (new)
  components/viewTools/{DebugToolbar,FilterCountLegend}/                (moved, Task 2)
  components/viewTools/OutputHistogram/{OutputHistogram.tsx,.module.css,.constants.ts} (new)
  components/viewTools/OutputHistogram/{HistogramChart,ClipToggle}/     (new)
  components/containers/{DebugToolbarContainer,OutputHistogramContainer}.tsx (modify / new)
  services/mosaicOverlay/createMosaicOverlay.ts                         (modify)
  services/mosaicOverlay/mosaicOverlay.constants.ts                     (modify)
  services/mosaicOverlay/@types/OverlayState.ts                         (modify)
  services/mosaicOverlay/gpu/passes/{blurPasses,createAnchorPass,createChromaPasses,fullscreenPass,encodeFullscreen,outputBindGroup}.ts (moved, Task 1)
  services/mosaicOverlay/gpu/passes/encodeOutput.ts                     (new, Task 1)
  services/mosaicOverlay/gpu/{frameLoop,encodeFrame,pipelines}.ts       (modify: imports; frameLoop Tasks 1, 6)
  services/mosaicOverlay/gpu/histogramReadback.ts                       (new)
  services/mosaicOverlay/utils/{packDisplay.ts (modify), outputHistogramOf.ts (new)}
  services/mosaicOverlay/shaders/output/fragment.wesl, lib/display.wesl, lib/constants.wesl (modify)
  services/mosaicOverlay/shaders/output/clip.wesl                       (new: plain functions)
packages/explorer/tests/
  overlay/{packDisplay (modify), outputHistogramOf (new)}.test.ts
  mosaic/histogram/{binHeights,clipShare,clippedChannels}.test.ts       (new)
  store/{mosaicSlice (modify), followHistogramSaga (new), followClipInspectSaga (new)}.test.ts
  sagas/mosaicSaga.test.ts, mosaic/{manifestsAcrossScenes,residentAcrossScenes}.test.ts (modify: overlay fakes)
  services/mosaicOverlay/shaderConstants.parity.test.ts                 (modify: eight rows)
tools/gpuCheck/
  page/harness/output/{outputOnto,chromaOutput}.ts, page/harness/cost/frameRig.ts, page/checks/frame/contrastCheck.ts, page/harness/{groupOnce,resolveTexel,accumulateOnce}.ts (modify)
  page/checks/output/histogramCheck.ts, histogramCheck.constants.ts     (new)
  @types/HistogramCase.ts                                               (new)
  gpuCheck.constants.ts, README.md                                      (modify)
```

---

## Ground preparation (own commits, first)

### Task 1: Pass builders into `gpu/passes/`; the output pass into `encodeOutput`

**Files:** move (git mv, imports rewritten) `services/mosaicOverlay/gpu/{blurPasses,createAnchorPass,createChromaPasses,fullscreenPass,encodeFullscreen,outputBindGroup}.ts` → `gpu/passes/`; create `gpu/passes/encodeOutput.ts`; modify `gpu/frameLoop.ts`, `gpu/encodeFrame.ts`, `gpu/pipelines.ts` (imports, if any), `tools/gpuCheck/page/harness/output/outputOnto.ts`, and every importer the typecheck names (`tools/gpuCheck/page/checks/frame/contrastCheck.ts`, `page/harness/{groupOnce,resolveTexel}.ts`, `page/harness/output/chromaOutput.ts`, `page/harness/cost/frameRig.ts`), `tools/gpuCheck/README.md` (paths).

**Rule for `passes/`:** every file that builds or encodes a fullscreen pass. `encodeFrame` (the per-view mesh draws, composite and resolve), `frameLoop`, `pipelines`, `sceneMeshes`, `textures`, `viewTargets` stay in `gpu/`, which drops from 12 entries to 7.

**Contract:**
```ts
/**
 * The frame's tail, after its views are drawn: `blurs` in order (the base view's blur while local contrast draws,
 * the colour noise blur while its σ > 0, the coverage fill), then the output pass onto the canvas. The frame loop
 * and gpu-check both encode the output through it.
 */
export function encodeOutput(
    encoder: GPUCommandEncoder,
    blurs: FullscreenPass[],
    output: FullscreenPass,
): void;
```
`frameLoop` keeps choosing which blurs run (`frameLoop.ts:221-224`) and passes them in; `encodeOutput` replaces `frameLoop.ts:218-225`'s `encodeFullscreen` call. `outputOnto` calls `encodeOutput(encoder, [], pass)`.

- [ ] No new test: moves and one extraction. The folder-size, filename and service-module convention tests are the check.
- [ ] `npm run gpu-check` passes unchanged.
- [ ] Verify. Commit.

### Task 2: `components/viewTools/`

**Files:** move (git mv, imports rewritten) `components/DebugToolbar/` → `components/viewTools/DebugToolbar/`, `components/FilterCountLegend/` → `components/viewTools/FilterCountLegend/`; modify `App.tsx`, `components/containers/DebugToolbarContainer.tsx`, and every relative import inside the moved files (`../common/Panel/…` becomes `../../common/Panel/…`).

**Why:** `components/` holds 12 entries; this takes it to 11, and the histogram lands in `viewTools/` (Task 8).

- [ ] No new test: moves only. The folder-size and CSS convention tests are the check.
- [ ] The app looks unchanged: Debug (press `d`) and the legend at 1728 wide, one headless screenshot.
- [ ] Verify. Commit.

---

## Feature

### Task 3: Types, constants, tokens

**Files:** create `@types/overlay/histogram/{RgbChannel,ClipSide,ClipInspect,OutputHistogram,HistogramGeometry}.ts`, `utils/mosaic/histogram/histogram.constants.ts`; modify `services/mosaicOverlay/mosaicOverlay.constants.ts`, `packages/shared/src/styles/tokens.css`.

**Types** (each with its doc comment as written):
```ts
/** One colour channel of the output, in the histogram's draw order. */
export type RgbChannel = 'red' | 'green' | 'blue';
/** An end of the output's range: shadows at level 0, highlights at level 255. */
export type ClipSide = 'shadows' | 'highlights';
/** Which clip overlays draw: blue over crushed blacks, red over blown whites. */
export type ClipInspect = Readonly<Record<ClipSide, boolean>>;
/**
 * The mosaic pixels on screen by 8-bit output level, as plain arrays (the store's serializability check).
 * Shares are of `total`, and 0 (never NaN) when `total` is 0.
 */
export type OutputHistogram = {
    /** 256 counts per channel, level 0 to 255. */
    readonly bins: Readonly<Record<RgbChannel, readonly number[]>>;
    /** Mosaic pixels counted; every pixel adds one to each channel. */
    readonly total: number;
    /** Share with any channel at each end: the figure beside the triangle and the pixels the overlay paints. */
    readonly clip: Readonly<Record<ClipSide, number>>;
};
/** The histogram chart's fixed dimensions, in viewBox units: one unit per output level across. */
export type HistogramGeometry = { readonly width: number; readonly height: number };
```

**Constants:**

| constant | file | value |
| --- | --- | --- |
| `HISTOGRAM_LEVELS` | `utils/mosaic/histogram/histogram.constants.ts` | 256 |
| `CLIP_INSPECT_OFF` | same | `{ shadows: false, highlights: false }` |
| `CLIP_INSPECT_BITS` | same | `{ shadows: 1, highlights: 2 }` (`Record<ClipSide, number>`) |
| `CLIP_TINTS` | same | `{ shadows: [0, 0, 1], highlights: [1, 0, 0] }` (`Record<ClipSide, Vec3>`, sRGB output values) |
| `CLIP_SHARE_TRACE` | same | 0.001 (below it the figure reads "<0.1 %") |
| `HISTOGRAM_WORDS` | `mosaicOverlay.constants.ts` | `3 * HISTOGRAM_LEVELS + 2` (770) |
| `HISTOGRAM_CLIP_WORDS` | same | `{ shadows: 3 * HISTOGRAM_LEVELS, highlights: 3 * HISTOGRAM_LEVELS + 1 }` (768, 769) |
| `READBACK_INTERVAL_MS` | same | 250 |

`CLIP_TINTS` is the overlay colour's one home (spec C9): the shader mirrors it, the panel reads it through `cssRgb`.

**Tokens** (`tokens.css`, beside the filter colours, each with a one-line comment): `--color-histogram-red: rgb(217 0 0)`, `--color-histogram-green: rgb(0 217 0)`, `--color-histogram-blue: rgb(0 0 217)`. Pure primaries at one intensity, so the three `screen`-blended read as the neutral grey rgb(217 217 217) where they all overlap.

- [ ] No new test: types and constants. The type-doc and constants convention tests are the check.
- [ ] Verify. Commit.

### Task 4: The readback and the histogram decoder

**Files:** create `services/mosaicOverlay/gpu/histogramReadback.ts`, `services/mosaicOverlay/utils/outputHistogramOf.ts`, `tests/overlay/outputHistogramOf.test.ts`.

**Labels:** `output-histogram-bins`, `output-histogram-staging`, `output-histogram-copy` (the copy's encoder).

**Contract:**
```ts
/**
 * The output pass's histogram on its way to the CPU. `clear` runs in every drawn frame; `poll` runs every tick
 * and reads a drawn frame's counts at most every READBACK_INTERVAL_MS through one staging buffer, skipping while
 * a map is pending, so the frame loop never waits. Emits only a histogram that differs from the last it emitted.
 */
export function createHistogramReadback(device: GPUDevice): {
    readonly bins: GPUBuffer; // HISTOGRAM_WORDS u32, STORAGE | COPY_SRC | COPY_DST
    clear(encoder: GPUCommandEncoder): void; // encoder.clearBuffer(bins); marks a frame drawn
    poll(now: number): void;
    subscribe(listener: (histogram: OutputHistogram) => void): () => void;
};

/** The bins buffer's words (layout below) as a histogram; shares are 0 when no pixel was counted. */
export function outputHistogramOf(words: readonly number[]): OutputHistogram;
```

**Bins buffer (3080 B):**

| words | holds |
| --- | --- |
| 0–255 | red: mosaic pixels at each output level |
| 256–511 | green |
| 512–767 | blue |
| 768 | pixels with any channel at level 0 |
| 769 | pixels with any channel at level 255 |

**`poll(now)` behaviour:** returns at once unless a frame was drawn since the last copy, `now − last copy ≥ READBACK_INTERVAL_MS`, and no map is pending. Then: a command encoder with `copyBufferToBuffer(bins → staging)`, submitted; clear the drawn mark; `staging.mapAsync(GPUMapMode.READ)`, whose resolution copies the words into a plain `number[]`, unmaps, drops it when `sameNumbers` (`utils/seams/sameNumbers.ts`) says it equals the last emitted words, else decodes it with `outputHistogramOf` and calls every listener. A rejected map (a lost device) is caught and leaves the readback pending for good. The listeners are a `Set` inside the factory (no module-level state).

- [ ] Test `outputHistogramOf splits the words into channels, totals and shares`: 10 pixels; red 2 at level 0, 5 at level 128, 3 at level 255; green 4 at level 0, 6 at level 200; blue 10 at level 10; word 768 = 4, word 769 = 3. Expect `total` 10, `bins.red[128]` 5, `bins.blue[10]` 10, `bins.red[255]` 3, `clip` `{ shadows: 0.4, highlights: 0.3 }`.
- [ ] Test `outputHistogramOf of no pixels has zero shares`: 770 zeros → `total` 0, every share 0 (`Number.isNaN` false for each).
- [ ] No unit test for the readback (it is GPU and timing); Task 5's `histogram-known-counts` reads through it.
- [ ] Verify. Commit.

### Task 5: The output fragment counts and tints · review: yes

**Files:** `services/mosaicOverlay/shaders/output/fragment.wesl` (binding 10, the count, the tint call), create `shaders/output/clip.wesl` (plain functions: `clipLevels`, `clipTint`), `shaders/lib/display.wesl` (`clipInspect` and its layout row), `shaders/lib/constants.wesl` (the mirrors), `gpu/pipelines.ts` (only if the output pipeline's layout must name the storage binding; it is `'auto'` today), `services/mosaicOverlay/utils/packDisplay.ts`, `gpu/passes/outputBindGroup.ts`, `gpu/passes/encodeOutput.ts`, `gpu/frameLoop.ts` (a `readback` parameter, passed to `outputBindGroup` and `encodeOutput`; `packDisplay`'s new argument is `CLIP_INSPECT_OFF` until Task 6), `services/mosaicOverlay/createMosaicOverlay.ts` (creates the readback and passes it to `startFrameLoop`), `tests/overlay/packDisplay.test.ts`, `tests/services/mosaicOverlay/shaderConstants.parity.test.ts`, `tools/gpuCheck/page/harness/output/{outputOnto,chromaOutput}.ts`, `page/harness/cost/frameRig.ts`, every `packDisplay` caller in `tools/gpuCheck/` (`contrastCheck`, `accumulateOnce`, `groupOnce`, `resolveTexel`, `chromaOutput`, `frameRig`), create `tools/gpuCheck/page/checks/output/{histogramCheck,histogramCheck.constants}.ts` and `tools/gpuCheck/@types/HistogramCase.ts`, modify `tools/gpuCheck/gpuCheck.constants.ts` (`PAGE_CHECKS`) and `README.md`. Nothing polls until Task 6.

**Contract:**
```ts
export function packDisplay(display: MosaicDisplay, opacity: number, inspect: ClipInspect, draws: OverlayDraw[]): PackedDisplay;
export function outputBindGroup(
    device: GPUDevice,
    output: GPURenderPipeline,
    displayBuffer: GPUBuffer,
    screen: Pick<SizedTargets, 'display' | 'luminance'>,
    sampler: GPUSampler,
    blurs: Record<'contrast' | 'chroma' | 'fill', BoundBlur>,
    bins: GPUBuffer, // binding 10
): GPUBindGroup;
export function encodeOutput(
    encoder: GPUCommandEncoder,
    blurs: FullscreenPass[],
    output: FullscreenPass,
    readback: Pick<ReturnType<typeof createHistogramReadback>, 'clear'>, // cleared before the output pass
): void;
export function startFrameLoop(gpu, host, state, textures, meshes, readback: ReturnType<typeof createHistogramReadback>): () => void;
/** Runs in the page; now also returns the readback its output pass counted into. */
export function outputOnto(…as today…): ReturnType<typeof createHistogramReadback>;
```

**Display row, after this task** (144 B, size unchanged):

| word | byte | field |
| --- | --- | --- |
| 33 | 132 | chromaFade (as today) |
| **34** | **136** | **clipInspect u32: `shadows` bit 1, `highlights` bit 2 (0 off, 1, 2, 3 both)** |
| 35 | 140 | padding |

**Output fragment, in order** (`output/fragment.wesl`, the bins declared there as `@group(0) @binding(10) var<storage, read_write> histogram: array<atomic<u32>, HISTOGRAM_WORDS>`; `clipLevels(colour) -> vec3u` and `clipTint(colour, levels, inspect) -> vec3f` in `output/clip.wesl`):
1. The coverage early-return, unchanged: nothing below runs for a pixel without data.
2. The colour as today, to the encoded `out`, before the opacity premultiply.
3. Count: `levels = vec3u(round(clamp(out, 0, 1) × 255))`; `atomicAdd` 1 at `levels.r`, `256 + levels.g`, `512 + levels.b`; `atomicAdd` 1 at word 768 when any level is 0, at word 769 when any is 255.
4. Tint: with bit 1 of `display.clipInspect` and any level 0, `out` becomes the shadow tint; then, with bit 2 and any level 255, the highlight tint (a pixel clipped at both ends takes the highlight tint).
5. The premultiply, unchanged.

**Mirrored constants:** `lib/constants.wesl` gains the TS mirrors, each a row in `tests/services/mosaicOverlay/shaderConstants.parity.test.ts`: `HISTOGRAM_LEVELS = 256u`, `HISTOGRAM_WORDS = 770u`, `HISTOGRAM_SHADOWS_WORD = 768u` and `HISTOGRAM_HIGHLIGHTS_WORD = 769u` (from `HISTOGRAM_CLIP_WORDS`), `CLIP_INSPECT_SHADOWS = 1u` and `CLIP_INSPECT_HIGHLIGHTS = 2u` (from `CLIP_INSPECT_BITS`), `CLIP_TINT_SHADOWS = vec3f(0.0, 0.0, 1.0)` and `CLIP_TINT_HIGHLIGHTS = vec3f(1.0, 0.0, 0.0)` (from `CLIP_TINTS`). Shader-only values (the 255 scale) stay beside their code.

**gpu-check cases** (`checks/output/histogramCheck.ts`, through `outputOnto`, onto an `rgba8unorm` target, finish at the identity, opacity 1, read back with `page/harness/readTexture.ts`). The display target is 8 × 8 in four 4 × 4 quadrants: black, white, a colour with exactly one channel at 0, and one at coverage alpha 0. Pick the colour so every channel's level lies at least 0.1 of a level from a rounding tie (the identity finish moves values by about 1e-4), and work its levels out by hand into `histogramCheck.constants.ts`.

| case | passes when |
| --- | --- |
| `histogram-known-counts` | after `readback.poll`, the emitted histogram has `total` 48; each channel holds 16 at each counted quadrant's hand-computed level and 0 elsewhere; `clip` `{ shadows: 32/48, highlights: 16/48 }` (exact) |
| `histogram-matches-target` | the target's bytes, counted per channel in the check, equal the bins level for level (exact) |
| `clip-tint-shadows` | `clipInspect` 1: the black and the one-channel-zero quadrants read (0, 0, 255), the white quadrant its untinted bytes, the bins as in `histogram-known-counts` |
| `clip-tint-highlights` | `clipInspect` 2: the white quadrant reads (255, 0, 0), the others their untinted bytes |
| `clip-tint-both-highlights-win` | `clipInspect` 3 over a 1 × 1 target of display-linear (1, 0, 0): it reads (255, 0, 0) |

- [ ] Test `packDisplay writes the clip inspect code at word 34 and keeps the row at 144 B`: `{ shadows: true, highlights: false }` → word 34 = 1; `{ false, true }` → 2; both → 3; `CLIP_INSPECT_OFF` → 0; `display.byteLength` 144 in each.
- [ ] The eight parity rows pass, and `weslNames` and `shaderFolderShape` pass.
- [ ] `npm run gpu-check`: the five new cases pass and every existing case passes unchanged (they now bind and clear the bins).
- [ ] `frame-cost` on `main` and on this commit, same machine: record both medians (fov 0.5° and 0.05°) in the task report and later the PR. Over +1 ms at fov 0.5° → stop and report to the coordinator with the numbers (owner ruling 5; the count-word fallback in spec Risks is a contract change).
- [ ] Verify. Commit.

### Task 6: The overlay's `setInspect` and `subscribe` · review: yes

**Files:** `@types/overlay/MosaicOverlay.ts`, `services/mosaicOverlay/createMosaicOverlay.ts`, `services/mosaicOverlay/@types/OverlayState.ts`, `gpu/frameLoop.ts`, the overlay fakes that run `mosaicSaga`: `tests/sagas/mosaicSaga.test.ts`, `tests/mosaic/manifestsAcrossScenes.test.ts`, `tests/mosaic/residentAcrossScenes.test.ts` (and any other the suite names once Task 7 forks the new sagas).

**Contract:**
```ts
export type MosaicOverlay = {
    // … as today, plus:
    /** Draws the clip overlay for the shown sides: a redraw, never an upload. */
    setInspect(inspect: ClipInspect): void;
    /** The output histogram, at most every READBACK_INTERVAL_MS and only when it changed; returns the unsubscribe. */
    subscribe(listener: (histogram: OutputHistogram) => void): () => void;
};
/** … `inspect` is the clip overlay `setInspect` last set (CLIP_INSPECT_OFF at first). */
export type OverlayState = { scene: OverlayScene; display: MosaicDisplay | null; opacity: number; inspect: ClipInspect; dirty: boolean };
```

**Behaviour:** `setInspect` sets `state.inspect` and marks dirty, as `setOpacity` does for `state.opacity`. `subscribe` is the readback's. The frame loop passes `state.inspect` to `packDisplay` and calls `readback.poll(performance.now())` in `tick` after `draw()`. Each fake gains `setInspect: vi.fn()` and `subscribe: vi.fn(() => () => {})`; the casts (`as unknown as MosaicOverlay`) hide a missing one from the typecheck, so the suite is the check.

- [ ] No new test: wiring; `gpu-check` covers the counting and the readback, Task 8's browser check the live path.
- [ ] `frameLoop.ts` is under 250 lines.
- [ ] Verify (full vitest). Commit.

### Task 7: The store: state, reducers, selectors, sagas · review: yes

**Files:** `@types/store/MosaicState.ts`, `store/mosaic/{actions,mosaicSlice,mosaic.constants,mosaicSaga,mosaicSaga.constants}.ts`, move `store/mosaic/selectors.ts` → `store/mosaic/selectors/{selectMosaic,selectGpuMissing,selectMosaicDrawing}.ts` (git mv, every importer rewritten) and create `store/mosaic/selectors/{selectOutputHistogram,selectClipInspect,selectShownClip}.ts`, create `store/mosaic/mosaicSaga/{followHistogramSaga,followClipInspectSaga}.ts`, tests `tests/store/mosaicSlice.test.ts` (modify), `tests/store/{followHistogramSaga,followClipInspectSaga}.test.ts` (create).

**Contract:**
```ts
// MosaicState gains (doc comment: the histogram and the clip pins are the session's, the hover the panel's):
histogram: OutputHistogram | null;
clipInspect: ClipInspect;
clipPreview: ClipSide | null;
// mosaicSlice reducers, exported from actions.ts:
histogramMeasured(state, action: PayloadAction<OutputHistogram>): void;
clipInspectSet(state, action: PayloadAction<ClipInspect>): void;
clipPreviewSet(state, action: PayloadAction<ClipSide | null>): void;
// store/mosaic/selectors/, one per file (six selectors: past the five selectors.ts may hold):
/** The latest output histogram, or null before the first and whenever the GPU is not ready. */
export function selectOutputHistogram(state: RootState): OutputHistogram | null;
export function selectClipInspect(state: RootState): ClipInspect;
// mosaicSaga.constants.ts:
/** Every action that writes clipInspect or clipPreview: the overlay must hear each. */
export const CLIP_WRITERS: string[]; // clipInspectSet, clipPreviewSet, mosaicCapped, mosaicCleared
/** The clip overlay drawn: the hovered side alone while one is hovered, else the pins (preview ?? inspect).
 *  A fresh object while hovering, so for sagas only. */
export function selectShownClip(state: RootState): ClipInspect;
export function* followHistogramSaga(): Generator;
export function* followClipInspectSaga(): Generator;
```

**Behaviour:**
- `MOSAIC_INITIAL_STATE`: `histogram: null`, `clipInspect: CLIP_INSPECT_OFF`, `clipPreview: null`.
- `selectionReset` (`mosaicCapped`, `mosaicCleared`) keeps `histogram` and `clipInspect` beside `stats`, `sigmas`, `gpu`, and resets `clipPreview`.
- `histogramMeasured` is `histogram`'s only writer. `selectOutputHistogram` returns it only while `gpu` is `'ready'` (a lost device has no output; derived, not cleared).
- `mosaicSaga` forks `followHistogramSaga` and `followClipInspectSaga` beside `followDisplaySaga`.
- `followHistogramSaga`: loop: read `mosaicOverlay` from the context (`contextSaga`); when present, fork a nested `streamHistogramSaga(overlay)` that opens `eventChannel((emit) => overlay.subscribe(emit), buffers.sliding(1))`, puts `histogramMeasured` per histogram and closes the channel in `finally`; then `take(gpuStatusChanged.type)` and cancel the fork. `SkyViewContainer` sets or nulls the context before each `gpuStatusChanged`, so the next loop reads the overlay of the new lifetime.
- `followClipInspectSaga`: `takeEvery(CLIP_WRITERS, …)`: read the overlay per action (a lost device takes it out of the context; none → return), `call(overlay.setInspect, yield select(selectShownClip))`.

- [ ] Test `mosaicCleared keeps the clip pins and the histogram and drops the hovered side`: from a state with `clipInspect { shadows: true, highlights: false }`, `clipPreview 'highlights'` and a histogram → after `mosaicCleared()`, the pins and the histogram are the same objects, `clipPreview` null.
- [ ] Test `selectOutputHistogram is null once the GPU is lost`: a state with a histogram and `gpu 'ready'` → the histogram; the same with `gpu 'lost'` → null.
- [ ] Test `followHistogramSaga puts each histogram the overlay emits`: a fake overlay whose `subscribe` keeps the listener; calling it twice puts two `histogramMeasured` with those objects, in order.
- [ ] Test `followHistogramSaga unsubscribes when the GPU status changes and follows the overlay the context then holds`: after `gpuStatusChanged('lost')` with the context's overlay set to null first, the first overlay's unsubscribe was called once, and a later emit through the old listener puts nothing.
- [ ] Test `followClipInspectSaga hands the overlay the hovered side alone, then the pins`: state pins `{ shadows: false, highlights: true }`; on `clipPreviewSet('shadows')` (state hover `'shadows'`) → `setInspect({ shadows: true, highlights: false })`; on `clipPreviewSet(null)` (state hover null) → `setInspect({ shadows: false, highlights: true })`.
- [ ] Test `followClipInspectSaga re-sends the pins when a cleared selection drops the hover`: on `mosaicCleared()` with state hover null, pins `{ shadows: true, highlights: false }` → `setInspect` with those pins.
- [ ] Verify (full vitest: the store-layout and saga-name tests). Commit.

### Task 8: The panel

**Files:** create `components/viewTools/OutputHistogram/{OutputHistogram.tsx,OutputHistogram.module.css,OutputHistogram.constants.ts}`, `components/viewTools/OutputHistogram/HistogramChart/{HistogramChart.tsx,HistogramChart.module.css}`, `components/viewTools/OutputHistogram/ClipToggle/{ClipToggle.tsx,ClipToggle.module.css,ClipToggle.constants.ts}`, `components/containers/OutputHistogramContainer.tsx`, `utils/mosaic/histogram/{binHeights,histogramPaths,clipShare,clippedChannels}.ts`, tests `tests/mosaic/histogram/{binHeights,clipShare,clippedChannels}.test.ts`; modify `App.tsx`.

**Design brief** (ui-ux.md template; the spec's "UI" section is the reviewer's copy):
```
Person and job: As a visitor tuning a field's look I need to see the finished picture's tones and where it
  clips, so that I can set the look without losing faint dust or star cores.
Surface: floating panel in the bottom-left column, above Debug, then the filter-count legend.
States: hidden (no mosaic drawing, or no histogram yet); empty (total 0: "No mosaic pixels on screen", toggles
  disabled showing "—", a pin still shown pressed); ideal; partial (tiles streaming: live); pinned; collapsed
  (header only; the tint on the image shows a pin); GPU lost (hidden). Figures "0 %" to "100.0 %" in a fixed width.
Actions and keys: click/Enter/Space a triangle → its overlay pins, the button shows pressed → again unpins.
  Hover a triangle (pointer) → its overlay alone shows → leave restores the pins. Focus does not preview.
  Escape in the open section → it closes, focus to its header. No shortcut.
Must not cover: search box, area panel, filter-count legend, Debug, Aladin's controls.
Widths: 1728 and 400; touch yes (tap toggles; no hover preview).
Out of scope: recipe rows, region drag, a shortcut, axes or grid lines, motion.
Report: ui-ux.md self-check, two screenshots per state, one line per check.
```

**Contract:**
```ts
/** Props of the output histogram panel: the latest histogram and the clip overlay's pins. */
export type OutputHistogramProps = {
    readonly histogram: OutputHistogram;
    readonly clipInspect: ClipInspect;
    readonly onToggleClip: (side: ClipSide) => void;
    readonly onPreviewClip: (side: ClipSide | null) => void;
};
/** Props of the histogram chart: the three channels drawn additively. */
export type HistogramChartProps = { readonly histogram: OutputHistogram };
/** Props of one clip triangle: its end, which channels clip there, its share and whether it is pinned. */
export type ClipToggleProps = {
    readonly side: ClipSide;
    readonly channels: Readonly<Record<RgbChannel, boolean>>;
    readonly share: number;
    readonly pressed: boolean;
    readonly disabled: boolean;
    readonly onToggle: () => void;
    readonly onPreview: (on: boolean) => void;
};
/** Each channel's bar height, 0–1: √(count / the tallest interior bin of all three), end bins capped at 1. */
export function binHeights(histogram: OutputHistogram): Record<RgbChannel, number[]>;
/** Each channel's closed area path through its bar heights, one viewBox unit per level, baseline at the bottom. */
export function histogramPaths(heights: Record<RgbChannel, number[]>, geometry: HistogramGeometry): Record<RgbChannel, string>;
/** Per channel, whether any pixel sits at that end: level 0 for shadows, level 255 for highlights (the triangle's tint). */
export function clippedChannels(histogram: OutputHistogram, side: ClipSide): Record<RgbChannel, boolean>;
/** The figure beside a triangle: "0 %", "<0.1 %" under CLIP_SHARE_TRACE, else one decimal; a no-break space before "%". */
export function clipShare(share: number): string;
```

**Values:**
- `HISTOGRAM_GEOMETRY` (`OutputHistogram.constants.ts`): `{ width: HISTOGRAM_LEVELS, height: 64 }` (one unit per level); the SVG scales to the panel's content width.
- Copy (constants): section title "Histogram"; toggle words "Blacks", "Whites"; accessible names "Clipped blacks", "Clipped whites"; empty "No mosaic pixels on screen"; disabled figure "—"; chart `aria-label` "Histogram of the mosaic on screen".
- `binHeights`' peak: the largest count over levels 1–254 of all three channels; when that is 0, the largest over all levels; when that is 0 too, every height is 0.
- Chart paths: `fill: var(--color-histogram-<channel>)`, `mix-blend-mode: screen`; the `<svg>` has `isolation: isolate`.
- A toggle's triangle: three stacked triangles in the channel tokens, `screen`-blended, each shown when `channels[c]`; none shown → a dim outline (`--border-control`). `channels` is `clippedChannels(histogram, side)`, `share` is `clip[side]`.
- Pressed: `--surface-control-active` plate and a ring in `--clip-tint` (`cssRgb(CLIP_TINTS[side])`, set as a custom property in `style`); `aria-pressed`. Hover styles behind `@media (hover: hover)`; `:focus-visible` ring. Targets at least 24 × 24 px.
- Layout: a grid row, black toggle at the start, white toggle at the end, the chart below; the panel's root sets `pointer-events: auto` (its column is passive), as `DebugToolbar.module.css` does.
- The container: `selectMosaicDrawing`, `selectOutputHistogram`, `selectClipInspect`; returns null unless drawing and the histogram is not null; `onToggleClip(side)` dispatches `clipInspectSet({ ...clipInspect, [side]: !clipInspect[side] })`; `onPreviewClip` dispatches `clipPreviewSet`. `App.tsx` puts it first in `bottomLeftColumn`.

- [ ] Test `binHeights is the square root of each count over the tallest interior bin`: red level 10 = 100, green level 20 = 25, blue level 30 = 1 → 1, 0.5, 0.1.
- [ ] Test `binHeights leaves the end bins out of the peak and caps them at full height`: red level 0 = 10000, red level 10 = 100, red level 255 = 400, green level 50 = 25 → red[0] 1, red[10] 1, red[255] 1, green[50] 0.5.
- [ ] Test `binHeights scales by the tallest end bin when every pixel clips`: only red level 0 = 9 and green level 255 = 4 → red[0] 1, green[255] 0.6667 (1e-4); and an all-zero histogram → every height 0.
- [ ] Test `clippedChannels reads level 0 for shadows and level 255 for highlights`: red level 0 = 2, green level 255 = 1, blue level 128 = 5 → shadows `{ red: true, green: false, blue: false }`, highlights `{ red: false, green: true, blue: false }`.
- [ ] Test `clipShare reads none, a trace and one decimal`: 0 → "0 %", 0.0004 → "<0.1 %", 0.001 → "0.1 %" (the trace boundary is a classifier), 0.0123 → "1.2 %", 1 → "100.0 %" (each with U+00A0 before "%").
- [ ] Browser check (headless GPU Chromium, renderer logged), screenshots at 1728 and 400 wide of every state in the brief, each looked at; the ui-ux.md "Before you commit" list worked through, one line per item. The live path: select an area with a preset, see the histogram move while panning and while dragging a look slider; pin blacks, see blue on the sky; hover whites, see red, leave, see it go; collapse with a pin on; clear the selection and see the panel go.
- [ ] Remove one thing (ui-ux step 8) and say what.
- [ ] Verify. Commit.

---

## Review Focus

1. **The counts drift from the picture.** `histogram-matches-target`, `histogram-known-counts` (Task 5): the bins equal the bytes on the target, the coverage-0 quadrant is uncounted.
2. **The tint changes the counts, or paints the wrong pixels.** `clip-tint-*` (Task 5).
3. **The row drifts between `packDisplay` and the shader.** `packDisplay writes the clip inspect code at word 34…` and the parity rows (Task 5).
4. **The frame stalls or the histogram goes stale.** The readback never awaits and reads from `poll` (Task 4); a still view after a pan shows the last frame's histogram (Task 8's browser check).
5. **The overlay and the store disagree.** `followClipInspectSaga re-sends the pins when a cleared selection drops the hover`, `mosaicCleared keeps the clip pins…` (Task 7).
6. **A lost device leaves a stale panel or a dangling channel.** `selectOutputHistogram is null once the GPU is lost`, `followHistogramSaga unsubscribes when the GPU status changes…` (Task 7).

## Definition of Done

- **Deliverables:**
  - Prep: `services/mosaicOverlay/gpu/passes/` with `encodeOutput`; `components/viewTools/` with `DebugToolbar` and `FilterCountLegend`.
  - Types: `RgbChannel`, `ClipSide`, `ClipInspect`, `OutputHistogram`, `HistogramGeometry`.
  - GPU: the output fragment's bins, clip counters and tint; `Display.clipInspect` at word 34; binding 10; `createHistogramReadback`; `outputHistogramOf`.
  - Overlay: `MosaicOverlay.setInspect`, `MosaicOverlay.subscribe`.
  - Store: `histogram`, `clipInspect`, `clipPreview`; `histogramMeasured`, `clipInspectSet`, `clipPreviewSet`; `selectOutputHistogram`, `selectClipInspect`, `selectShownClip` (the slice's selectors in `selectors/`); `CLIP_WRITERS`; `followHistogramSaga`, `followClipInspectSaga`.
  - UI: `OutputHistogram`, `HistogramChart`, `ClipToggle`, `OutputHistogramContainer`; `binHeights`, `histogramPaths`, `clipShare`, `clippedChannels`; three channel tokens.
  - Tools: five gpu-check cases in the README's table; `frame-cost` medians for `main` and the branch in the PR.
- **Observable behaviours:**
  - The panel appears above Debug once a mosaic draws and goes when the selection clears.
  - Three channels overlap additively, grey-white where all three meet; the shape moves live while panning and while a look slider drags, and holds still on a still view.
  - Each triangle lights in the colours of the channels that clip at its end, white when all three; its figure is the clipped share and reads "0 %" exactly when the triangle is unlit.
  - Click a triangle: blue (blacks) or red (whites) over exactly those pixels, the button pressed; click again: gone. Hover previews; leaving restores the pins.
  - Panned off the mosaic: "No mosaic pixels on screen", toggles disabled.
  - Collapsed: header only; Escape in the open section closes it.
  - At 400 wide nothing overflows or covers the area panel, the legend or Debug.
  - Moving the opacity slider leaves the histogram still.
- **Deferred:**
  - Recipe rows (separate task).
  - Region drag on the histogram; a clipping shortcut; a luminance or per-filter histogram.
  - Counting only on read frames (the spec's contention fallback), unless Task 5's `frame-cost` asks for it.

## Radar (entanglement-radar over the spec and this plan, 2026-12-15)

**Fixed before the plan locked:**
1. **`histogram` had two writers** (`histogramMeasured` and a clear in `gpuStatusChanged`), and the draft spec carried a paragraph on how the readback's de-duplication interacts with a reducer clear. Now `histogramMeasured` is the one writer and a lost GPU hides it by derivation in `selectOutputHistogram` (spec C8, Task 7).
2. **The bins layout was three literals** (256, 768/769, 770) that had to agree. Now `HISTOGRAM_WORDS` and `HISTOGRAM_CLIP_WORDS` derive from `HISTOGRAM_LEVELS` (Task 3).
3. **`HISTOGRAM_GEOMETRY.width` was a second 256.** It references `HISTOGRAM_LEVELS` (Task 8).

**Looked at and kept, with the reason:**
- **Both-ends tint precedence (spec C5).** Essential: two independent overlays over one pixel need an order wherever their sets meet; with the any-channel rule (C4) a pure red core is in both. The all-channel rule would remove the overlap but leave a lit triangle beside "0 %".
- **`clipPreview` reset in `selectionReset`, `mosaicCapped`/`mosaicCleared` in `CLIP_WRITERS`.** Essential: hover exists only while the panel does, and the panel's lifetime is the mosaic status; the panel unmounts under the pointer with no pointer-leave. Handled by intent.md #4's one writers list, so the overlay hears every writer.
- **`total` beside `bins`.** Derivable (the sum of any channel's bins), kept as the shares' named denominator; one pure producer builds the immutable value. `channelClip`, flagged here the same way, was dropped by the owner's ruling 4: `clippedChannels` derives it from the end bins.
- **`clipInspect` in the `Display` row** braids view state into the recipe row's uniform; owner-fixed, and kept apart where it can be: `packDisplay` takes it as its own input and `MosaicDisplay` never carries it.

**Pre-existing knot this work deepens (left alone, backlog; the spec's "Left alone" line):** `selectionReset` resets the slice by spreading `MOSAIC_INITIAL_STATE` and keeps a growing list of session-scoped fields (`stats`, `sigmas`, `gpu`, now `histogram`, `clipInspect`). Selection-scoped and session-scoped fields share one flat state, so each new session field is a must-add to the keep list. Un-braided shape: the session fields in their own sub-object (or slice) that the reset never touches. A follow-up refactor, offered, not in scope.

**Already clean:** the counted colour has one home (the output fragment) and the checks prove the bytes equal the bins; the tint colours have one home (`CLIP_TINTS`, mirrored with a parity row); the readback never waits and owns its own timing; pins and hover are separate Intent with the shown overlay derived (`selectShownClip`, preview ?? inspect); the overlay is reached only through the saga context.
