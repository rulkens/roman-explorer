# Area export Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: `superpowers:subagent-driven-development`, under [`sdd-execution.md`](../conventions/sdd-execution.md) (decided; no other method). Steps use checkbox syntax. Written per [`plan-style.md`](../conventions/plan-style.md): contract code yes, implementation code no.

**Goal:** export the selected area for Photoshop as a TIFF folder (16-bit grey filter TIFFs, a 16-bit RGB composite, a stacking script) or as one layered 16-bit PSB, rendered offscreen tile by tile, written as it goes, with progress and a clean cancel.

**Architecture:** two preps make the renderer a canvas-free unit (`createOverlayRenderer`) that draws any pixel window of a frame. A third, mechanical one makes room under the folder cap. The export then adds a pure planner and two pure encoders that agree on a `BandSlice` → `FileWrite[]` contract, and a tile reader on its own GPU device. It adds a File System Access target with positioned writes, and a slice, a saga and a docked section in the area panel.

**Tech stack:** present only (TS, React, RTK, redux-saga, vitest, WebGPU, WESL). No new dependencies. No DOM test environment: pure helpers, encoders, the file target (against an in-memory fake) and the saga get tests; GPU behaviour is pinned in gpu-check; the UI is checked in headless GPU Chromium.

**Spec:** [`../specs/2026-12-15-area-export-design.md`](../specs/2026-12-15-area-export-design.md). Its "Ground preparation" section is Tasks 1–3, each its own commit, before the feature.

## Global constraints

- **Built on main `8acc057`** (the output histogram, #26). Pass builders live in `gpu/passes/`; there is no `encodeOutput` (callers use `encodeFullscreen`). The output colour is `shaders/output/colour.wesl::outputColour`; the count is the compute pass `shaders/histogram/compute.wesl` via `gpu/passes/createHistogramCount.ts`, binding the output group (`gpu/passes/outputGroupLayout.ts`); `gpu/histogramReadback.ts` has `bins`, `markDrawn`, `poll(now, encodeCount)`, `subscribe`. `packDisplay` takes `ClipInspect`; `OverlayState` has `inspect`. `file:line` citations are as of `8acc057`.
- **Shaders are WESL.** Any task that edits a `.wesl` file invokes the `wesl-shaders` skill first. A clean `tsc` proves nothing for a shader; `npm run gpu-check` is the gate. Every GPU resource gets a kebab-case `label:` (`<pass>-<role>`; the tile reader's are `export-…`, tools' are `gpucheck-…`).
- **Baselines.** Before Task 1, on the rebased branch: record `npm run gpu-check` (every case and `frame-cost` medians) and `npm run seam-check` in the ledger. seam-check needs `packages/explorer/public/data/coverage.moc.json` copied in (gitignored). Tasks 1 and 2 end with both identical to baseline (`frame-cost` within its run-to-run noise).
- `type` aliases, never `interface`. No barrels. One symbol per file in `utils/` and `@types/`. Constants in `<thing>.constants.ts`. Comments per [`comments.md`](../conventions/comments.md); every new exported type gets its multi-line doc comment (`typeDocs` test). Store layout per `tests/conventions/storeLayout.test.ts`. Sagas end in `Saga`.
- **Folder cap 12**, as of `8acc057`. Full: `src/@types/`, `src/utils/`, `utils/display/`, `@types/overlay/`, `tests/` (explorer), `tests/sagas/`, `tools/gpuCheck/@types/`. Add nothing to them. `store/`, `@types/store/` and `components/containers/` are full until Task 3. `services/mosaicOverlay/@types/` holds 11 and takes `FrameDraws` only.
- Tests per [`testing.md`](../conventions/testing.md): hand-computed expectations, round trips, independent properties; no restated constants, no mirrors. Explorer tests in `packages/explorer/tests/<area>/`; run one with `npx vitest run <path>`.
- **Tag + table, never a chain.** `RenderStage` and `ExportFormat` are tagged unions. Per-kind behaviour is a `Record<kind, …>` row (`ENCODERS`, `FILE_SIZE_CAP`, `STAGE_CHANNELS`, each encoder's per-stage placement table). An implementer brief that touches them forbids per-kind `if` chains.
- Read [`ui-ux.md`](../conventions/ui-ux.md) and load `create-component` before Task 13. Browser checks run headless with GPU Chromium (`tools/shot/launchGpuChromium.ts`) and log the WebGPU adapter. Leave the dev server running.
- **Every task's last step:** `npm run typecheck`, the targeted tests and `npx prettier --check .` are clean, then commit. Never `--no-verify`. No AI attribution in commits.

## File map

```
packages/explorer/src/
  services/gpu/initGpu.ts → requestGpuDevice.ts                         (rename + narrow, Task 1)
  services/mosaicOverlay/createMosaicOverlay.ts → services/skyOverlay/createMosaicOverlay.ts (move, Task 1)
  services/mosaicOverlay/gpu/frameLoop.ts → services/skyOverlay/loop/frameLoop.ts (move + shrink, Task 1)
  services/skyOverlay/skyOverlay.constants.ts                           (new: canvas style, from mosaicOverlay.constants, Task 1)
  services/mosaicOverlay/createOverlayRenderer.ts                       (new entry, Task 1)
  services/mosaicOverlay/gpu/{frameRenderer,sceneDraws}.ts              (new, Task 1)
  services/mosaicOverlay/@types/FrameDraws.ts                           (new, Task 1)
  services/mosaicOverlay/@types/OverlayState.ts                         (delete or move to skyOverlay, Task 1)
  services/mosaicOverlay/utils/packView.ts, shaders/lib/projection.wesl, mosaicOverlay.constants.ts (VIEW_BYTES) (modify, Task 2)
  @types/overlay/frame/{PixelWindow,FrameView,RenderFrame}.ts           (new, Tasks 1–2)
  utils/display/frame/{contrastFrame,chromaFrame,frameViews}.ts         (modify, Task 2)
  utils/display/frame/{fullWindow,windowView}.ts                        (new, Task 2)
  utils/display/frame/{windowMargin,renderWindow}.ts                    (new, Task 6)
  store/mosaic/mosaicSaga/streamLevelsSaga.ts, utils/wantedFrameChunks.ts (modify, Task 2)
  store/hooks.ts → store/@global/hooks.ts                               (move, Task 3)
  @types/store/*State.ts → @types/store/slices/                         (move, Task 3)
  components/containers/{AreaPanel,FilterChart,MosaicStatus,ProcessingRecipeRow,StepEditor}Container.tsx → containers/areaPanel/ (move, Task 3)
  @types/mosaic/export/{ExportFormat,ExportRequest,ExportJobState,ExportPlan,RenderStage,StackLayer,ExportProblem,TileReader}.ts (new, Task 4)
  @types/mosaic/export/encoding/{PixelBlock,BandSlice,Placement,FilePlan,FileWrite,Encoder}.ts (new, Task 4)
  @types/mosaic/export/files/{FileSink,ExportTarget,ExportFiles}.ts     (new, Task 4)
  @types/store/slices/ExportState.ts, @types/store/{RootState,SagaContext}.ts (new / modify, Tasks 4, 12)
  utils/mosaic/export/export.constants.ts                               (new, Task 4)
  utils/mosaic/export/{selectionOutline,exportFrame,planExport,stackLayers,bandTiles,toPixelBlock}.ts (new, Task 5)
  utils/mosaic/export/{soloDisplay,stageDisplay}.ts                     (new, Task 5)
  utils/mosaic/export/exportChunks.ts                                   (new, Task 6)
  services/tileReader/createTileReader.ts                               (new, Task 7)
  utils/mosaic/export/encoding/tiff/{tiffLayout,tiffSetEncoder,photoshopScript}.ts, photoshopScript.jsx, tiff.constants.ts (new, Task 8)
  utils/mosaic/export/encoding/psb/{psbLayout,layerRecord,soCoDescriptor,bigEndianPlanes,psbEncoder}.ts, psb.constants.ts (new, Task 9)
  utils/mosaic/export/encoding/icc/{sRGB-v4.icc,sGrey-v4.icc,*.LICENSE.md,icc.constants.ts} (new, Task 8)
  utils/mosaic/export/encoding/{encoderFor,exportProblem}.ts, encoding.constants.ts (new, Task 10)
  services/exportFiles/createExportFiles.ts                             (new, Task 11)
  store/export/{actions,exportSlice,export.constants,selectors,exportSaga,exportSaga.constants}.ts (new, Task 12)
  store/export/exportSaga/{freezeExportSaga,openFilesSaga,writeBandSaga,tileChunksSaga}.ts (new, Task 12)
  store/mosaic/{mosaicSlice,mosaic.constants}.ts, selectors/selectAreaPixelDeg.ts, @types/store/slices/MosaicState.ts (pixelDeg, Task 12)
  store/@global/sagas/rootSaga.ts, store/store.ts                       (modify, Task 12)
  store/@global/selectors/{selectExportEstimate,selectAreaPanelShown}.ts (new, Task 13)
  components/AreaPanel/AreaPanel.tsx                                    (modify: exportSection slot, Task 13)
  components/AreaPanel/ExportSection/** , components/containers/areaPanel/ExportSectionContainer.tsx (new, Task 13)
tools/gpuCheck/
  page/harness/cost/frameRig.ts                                         (modify: calls the renderer, Task 1)
  page/harness/checkDraws.ts                                            (new: frameRig's FrameDraws, shared with Task 7, Task 1)
  page/checks/tile/{tileSeamCheck,tileSeamCheck.constants}.ts, gpuCheck.constants.ts, README.md (new / modify, Task 7)
tools/seamCheck/page/seamPage.ts, tools/gpuCheck/page/** (projection, contrast, accumulate, group, chroma callers) (modify, Task 2)
.claude/rules/{one-symbol-per-file,store-layout}.md                     (modify, Task 3)
```

---

## Prep

### Task 1: P1, the renderer core · review: yes

**Files:** `services/gpu/initGpu.ts` → `services/gpu/requestGpuDevice.ts`; `services/mosaicOverlay/createMosaicOverlay.ts` → `services/skyOverlay/createMosaicOverlay.ts`; `services/mosaicOverlay/gpu/frameLoop.ts` → `services/skyOverlay/loop/frameLoop.ts`; create `services/skyOverlay/skyOverlay.constants.ts` (`OVERLAY_CANVAS_STYLE`, `OVERLAY_EMPTY_SCENE`, `OVERLAY_INITIAL_OPACITY` move out of `mosaicOverlay.constants.ts`), `services/mosaicOverlay/createOverlayRenderer.ts`, `gpu/frameRenderer.ts`, `gpu/sceneDraws.ts`, `@types/FrameDraws.ts`, `@types/overlay/frame/{PixelWindow,RenderFrame}.ts`; move `services/mosaicOverlay/@types/OverlayState.ts` to `services/skyOverlay/@types/OverlayState.ts`; modify `@types/overlay/GpuContext.ts` (doc: configured by skyOverlay), `components/containers/SkyViewContainer.tsx` (import path), `utils/display/frame/contrastFrame.ts` (its comment names frameLoop), `tools/gpuCheck/page/harness/cost/frameRig.ts`, create `tools/gpuCheck/page/harness/checkDraws.ts`, `tools/gpuCheck/README.md`, every test fake that imports the moved files (the typecheck names them).

**Why:** `startFrameLoop` braids the pass list with the canvas (`frameLoop.ts:132-143`, `:221`), and `frameRig.ts:119-123` copies its tail. The export needs the pass list with neither. The service-module rule (one entry, outsiders import only it) means the renderer must be `mosaicOverlay`'s entry, and the canvas loop a module of its own.

**Contract:**
```ts
// services/gpu/requestGpuDevice.ts — throws 'WebGPU is not supported in this browser' / 'no WebGPU adapter available', as initGpu does
export async function requestGpuDevice(): Promise<GPUDevice>;

// @types/overlay/frame/PixelWindow.ts
export type PixelWindow = { origin: Vec2; size: Vec2 };
// @types/overlay/frame/RenderFrame.ts (window is the whole frame until Task 2 gives it meaning)
export type RenderFrame = { view: OverlayView; window: PixelWindow; display: MosaicDisplay | null; opacity: number; inspect: ClipInspect };

// services/mosaicOverlay/@types/FrameDraws.ts
export type FrameDraws<S> = {
    plan(view: OverlayView, display: MosaicDisplay): S[][];   // Task 2 widens view to FrameView
    record(source: S, m: Mat3, display: MosaicDisplay): OverlayDraw;
    mesh(source: S): Pick<GpuMesh, 'offsets' | 'uv' | 'indices' | 'indexCount'>;
    bindGroup(source: S, layout: GPUBindGroupLayout, records: GPUBuffer): GPUBindGroup;
};

// services/mosaicOverlay/gpu/frameRenderer.ts
export function createFrameRenderer(device: GPUDevice, format: GPUTextureFormat): {
    /** The output pass's group 0 layout; the count pipeline shares it. */
    outputLayout: GPUBindGroupLayout;
    /** Encodes the passes onto `encoder`; the caller submits (frame-cost times them by wrapping the encoder). */
    render<S>(frame: RenderFrame, draws: FrameDraws<S>, target: GPUTexture, encoder: GPUCommandEncoder): void;
    /** The count pass over the last rendered frame (its output group and screen size); a no-op before one. */
    encodeCount(encoder: GPUCommandEncoder, count: ReturnType<typeof createHistogramCount>): void;
};
// services/mosaicOverlay/gpu/sceneDraws.ts
export function sceneDraws(
    scene: OverlayScene,
    textures: ReturnType<typeof createTextures>,
    meshes: ReturnType<typeof createSceneMeshes>,
): FrameDraws<DrawSource>;
// services/mosaicOverlay/createOverlayRenderer.ts — the module's one entry
export function createOverlayRenderer(device: GPUDevice, format: GPUTextureFormat): {
    uploadLevel(chunk: F16Chunk): void;
    evict(keys: ChunkKey[]): void;
    retain(owners: Set<string>): void;
    render(scene: OverlayScene, frame: RenderFrame, target: GPUTexture): void;
    poll(now: number): void;                                           // the histogram readback's
    subscribe(listener: (histogram: OutputHistogram) => void): () => void;
};
// services/skyOverlay/loop/frameLoop.ts
export function startFrameLoop(
    gpu: GpuContext,
    host: OverlayHost,
    state: OverlayState,
    renderer: ReturnType<typeof createOverlayRenderer>,
): () => void;
```

**Behaviour:**
- `createFrameRenderer` is `frameLoop.ts:62-233` less the canvas and the readback. It holds the pipelines (the output pipeline on `outputGroupLayout`), uniforms, `sized`, blurs, chroma/fill passes, records and output group. `render` does what `draw` does from `:144` on. It reads `frame.view` where `draw` read `host.readView()` and draws onto `target`, with `frame.display/opacity/inspect` where `draw` read `state`. The draw-plan, records, meshes and bind groups come from `draws` (`:168-201`, `:217-218`). The pass choice (`views.length > 1 ? blur : []`, chroma while σ > 0, fill, then the output pass, through `encodeFullscreen` as `:223-228`) stays inside `render`: this is the one copy. `encodeCount(encoder, count)` encodes `count.encode(encoder, lastOutputGroup, lastScreenSize)` and does nothing before the first render.
- `sceneDraws` is `:168-201`'s scene half: `planDraws(scene, view, display.layers, display.groupWeights.length, textures.has)`. `record(s, m, display)` returns `{ anchor: viewAnchor(m, meshes.of(s).anchor), filter, background: drawBackground(display, s), level }`.
- `createOverlayRenderer` creates `createTextures`, `createSceneMeshes`, `createFrameRenderer`, `createHistogramReadback` and `createHistogramCount(device, histogramCountPipeline(device, outputGroupLayout), readback.bins)` (all move out of `createMosaicOverlay`/`frameLoop`; the count pipeline must share the frame renderer's `outputGroupLayout`, so the frame renderer hands out `outputLayout`). `render(scene, frame, target)` makes an encoder, calls `frameRenderer.render(frame, sceneDraws(scene, textures, meshes), target, encoder)`, submits, then `readback.markDrawn()`. `poll(now)` is `readback.poll(now, (e) => frameRenderer.encodeCount(e, count))` (as `frameLoop.ts:238-241`).
- `createMosaicOverlay` (skyOverlay) makes the canvas, calls `requestGpuDevice`, configures the context as `initGpu` did (premultiplied, preferred format), inserts the canvas, builds `createOverlayRenderer(device, format)` and keeps today's `MosaicOverlay` API (`setScene` → `state.scene` + `renderer.retain(owners)`; `uploadLevel`/`evict` → renderer; `setDisplay`/`setOpacity`/`setInspect` → state; `subscribe` → renderer; `lost` as today).
- `startFrameLoop` keeps `host.readView()`, the dirty/signature check, the canvas sizing (`:136-143`), `renderer.render(state.scene, { view, window: fullWindow-equivalent, … }, context.getCurrentTexture())`, and `renderer.poll(performance.now())` in `tick`. Until Task 2, the window is `{ origin: [0, 0], size: devicePx(view) }` and nothing reads it.
- `frameRig` builds a `FrameDraws<number>` (member index as source) in `checkDraws.ts` from `checkQuad` and `memberBindGroup`, with `record(k) = groups[k].draw` (it ignores `m` and `display`). It keeps its own uniforms only where the renderer does not own them, and calls `createFrameRenderer(device, format).render(…)` with `opacity: CHECK_OPACITY`. Its `encodeFullscreen` call (`:119-123`) goes. `frame-cost` keeps measuring the same passes.

- [x] `services/mosaicOverlay/` has exactly one top-level entry (`createOverlayRenderer.ts`) and `services/skyOverlay/` one (`createMosaicOverlay.ts`); `serviceModules.test.ts` passes.
- [x] No new unit test: a move with the same pass list. gpu-check pins the passes; seam-check pins the live view.
- [x] `npm run gpu-check`: every case identical to baseline; `frame-cost` medians within noise of baseline (record both in the ledger).
- [x] `npm run seam-check`: identical to baseline.
- [x] The live app (headless GPU Chromium, 1728 wide): a selection draws and the histogram panel updates on pan.
- [x] Every file under 250 lines. Verify. Commit `P1: the renderer core, canvas-free; the sky overlay drives it`.

### Task 2: P2, the view window · review: yes

**Files:** `services/mosaicOverlay/shaders/lib/projection.wesl`, `shaders/probes/projectionProbe.wesl` (its View), `services/mosaicOverlay/utils/packView.ts`, `mosaicOverlay.constants.ts` (`VIEW_BYTES` 80), `gpu/frameRenderer.ts`, `gpu/sceneDraws.ts`, `@types/FrameDraws.ts`, create `@types/overlay/frame/FrameView.ts`, `utils/display/frame/{fullWindow,windowView}.ts`, modify `utils/display/frame/{contrastFrame,chromaFrame,frameViews}.ts`, `@types/overlay/frame/ContrastFrame.ts` (+ `window`), `services/skyOverlay/loop/frameLoop.ts`, `store/mosaic/mosaicSaga/streamLevelsSaga.ts`, `store/mosaic/mosaicSaga/utils/wantedFrameChunks.ts`, `tools/seamCheck/page/seamPage.ts`, `tools/gpuCheck/page/checks/accumulate/projectionCheck.ts`, `page/checks/frame/contrastCheck.ts`, `page/harness/{accumulateOnce,groupOnce}.ts`, `page/harness/output/chromaOutput.ts`, `page/harness/checkDraws.ts`, `page/harness/cost/frameRig.ts`; tests `tests/overlay/packView.test.ts` (create), `tests/display/frame/{contrastFrame,chromaFrame}.test.ts` (modify), `tests/display/frame/windowView.test.ts` (create).

**Why:** a tile is a pixel window of one frame. Clip is rescaled, never re-projected, so tiles share vertex positions. Every spatial pass sizes and maps its targets from the window, and its grid stays anchored to the frame.

**Contract:**
```ts
export type FrameView = { view: OverlayView; window: PixelWindow };       // @types/overlay/frame/FrameView.ts
export type ContrastFrame = BlurFrame & { view: OverlayView; window: PixelWindow };
export function fullWindow(view: OverlayView): PixelWindow;                 // origin [0,0], size devicePx(view)
export function windowView(view: OverlayView, window: PixelWindow): OverlayView; // the view itself for the whole window
export function packView(m: Mat3, view: OverlayView, window: PixelWindow): Float32Array<ArrayBuffer>; // 20 floats, 80 B
export function frameViews(view: OverlayView, window: PixelWindow, contrast: Omit<LocalContrastStep, 'kind'>): FrameView[];
export function contrastFrame(view: OverlayView, window: PixelWindow, radiusArcsec: number): ContrastFrame;
export function chromaFrame(view: OverlayView, window: PixelWindow, radiusArcsec: number): ChromaFrame;
// FrameDraws<S>.plan(frameView: FrameView, display: MosaicDisplay): S[][]
```

**View uniform** (`lib/projection.wesl` header, 80 B):

| byte | field |
| --- | --- |
| 0 | m: mat3x3f, three columns, each padded to 16 B (as today) |
| 48 | p: vec4f (fov rad, 0, frame width CSS px, frame height CSS px) (as today) |
| **64** | **window: vec4f (scale x, scale y, offset x, offset y) in clip space** |

`skyToClip` returns `vec4f(xy * view.window.xy + view.window.zw, z, 1)`, where `xy` is today's
`(-plane.x, plane.y * p.z / p.w)` and the seam-band z is unchanged. A window `(ox, oy, w, h)` of a `W × H` device-px frame
packs `(W / w, H / h, −cx · W / w, −cy · H / h)`, with `cx = 2 (ox + w / 2) / W − 1` and `cy = 1 − 2 (oy + h / 2) / H`.
The whole frame packs `(1, 1, 0, 0)`.

**Behaviour:**
- `contrastFrame`: the pixel `p` and the base view (centre, fov, size) are today's, computed from the whole frame
  (`devicePx(view)`). The base window is the base-pixel range covering the screen window's plane extent ± `pad`,
  floor/ceil on the base grid (centred: `baseSize` is even). `uvScale`/`uvOffset` map a window-local screen pixel to
  that base window's uv. For `fullWindow(view)` every field equals today's.
- `chromaFrame`: `factor` and `sigmaPx` as today, plus `phase` = window origin mod `f`. The box passes (`coarse.yz`)
  fill coarse texel t from window px t · f − phase, so any origin keeps the frame's grid. The target holds ⌈(phase + size) / f⌉ texels. For the whole window it equals today's.
- `frameRenderer.render` sizes each frame view's targets from its window (`resize(k, window.size)`), packs each view
  with its window, and builds the chroma and fill frames with `frame.window`. `sceneDraws.plan` runs `planDraws` on
  `windowView(view, window)`.
- The live callers pass `fullWindow(view)`. `wantedFrameChunks` maps `frameViews(…)` to `windowView` before
  `wantedChunks`, which therefore sees exactly today's views.
- gpu-check and seam-check callers pass the whole window.

- [x] Test `packView packs the whole frame as an identity window`: floats 16–19 = `(1, 1, 0, 0)`; byteLength 80.
- [x] Test `packView maps a window's centre to the clip origin`: frame `size [100, 50]`, dpr 1, window origin `[50, 0]` size `[50, 25]` → `(2, 2, −1, −1)`.
- [x] Test `contrastFrame of the whole window is today's frame`: the existing `contrastFrame.test.ts` cases pass with `fullWindow(view)` unchanged. No new copy of their numbers.
- [x] Test `contrastFrame: two overlapping tiles read the same base position for a shared frame pixel`: frame 1200 × 800 at fov 0.1°, radius 20″; tiles `(0,0,700,500)` and `(500,300,700,500)`. Frame pixel (600, 400) maps through each tile's uv and base window to the same base-frame coordinate (within 1e-9), and each base window's origin is an integer.
- [x] Test `chromaFrame: a frame pixel reads the same coarse texel from any window holding it`: same frame, radius 20″, two overlapping tiles with origins off the coarse grid. The coarse target covers each window, and frame pixel (600, 400) lands on the same coarse-grid coordinate through both (within 1e-9). (Landed first with a snap-or-throw; replaced after Task 6 by `phase`.)
- [x] Test `windowView of the whole window is the view itself` (`toBe`). Test `windowView of a quarter window is centred on that quarter's sky position`: frame centred at (ra 0, dec 0), fov 1°, 1000 × 1000, rotation 0. The window `(500, 0, 500, 500)` (top right) centres near (ra −0.25°, dec +0.25°), hand-computed through the AIT inverse to 1e-6°. East is left, so top right is negative ra offset.
- [x] `npm run gpu-check` and `npm run seam-check`: identical to baseline.
- [x] Verify. Commit `P2: the view window: tiles are pixel windows of one frame`.

### Task 3: R, room under the folder cap

**Files:** move `store/hooks.ts` → `store/@global/hooks.ts`; move every `@types/store/*State.ts` except `RootState.ts` → `@types/store/slices/`; move `components/containers/{AreaPanelContainer,FilterChartContainer,MosaicStatusContainer,ProcessingRecipeRowContainer,StepEditorContainer}.tsx` → `components/containers/areaPanel/`; rewrite every importer (`git grep` names them: about 11 for hooks, 44 for the states, `App.tsx` and each other for the containers); modify `.claude/rules/one-symbol-per-file.md` and `.claude/rules/store-layout.md` (the slice states now live in `@types/store/slices/`; `store/@global/` also holds `hooks.ts`).

- [x] `folderSize`, `storeLayout`, `serviceModules` and the full suite pass; `store/`, `@types/store/`, `components/containers/` hold ≤ 11.
- [x] No new test: moves.
- [x] Verify. Commit `R: room under the folder cap for the export slice and its container`.

---

## Feature

### Task 4: Export types and constants

**Files:** create every type file listed in the spec's "Contracts / Export" under `@types/mosaic/export/`, `@types/mosaic/export/encoding/`, `@types/mosaic/export/files/`; create `@types/store/slices/ExportState.ts`; create `utils/mosaic/export/export.constants.ts`; modify `@types/store/RootState.ts` only if it lists slices by hand.

**Contract:** the spec's type block, verbatim in shape (`ExportFormat`, `ExportRequest { level; format; skipped }`, `ExportJobState` with a `kind` tag, `RenderStage`, `ExportPlan`, `StackLayer`, `ExportProblem`, `PixelBlock`, `BandSlice`, `Placement`, `FilePlan { name; size; fixed }`, `FileWrite`, `Encoder`, `FileSink`, `ExportTarget`, `ExportFiles`, `TileReader`), plus:
```ts
export type ExportState = { request: ExportRequest; job: ExportJobState };
// utils/mosaic/export/export.constants.ts
export const EXPORT_TILE_PX = 2048;           // a tile's edge and a band's rows (spec Risks: margin cost)
export const EXPORT_MAX_EDGE_PX = 32768;      // one composite band at 2048 rows stays ≤ 400 MB
export const STAGE_CHANNELS: Record<RenderStage['kind'], 1 | 3> = { filter: 1, composite: 3 };
```

- [x] No test: types and constants.
- [x] Verify. Commit.

### Task 5: The planner and the solo row · review: yes

**Files:** create `utils/mosaic/export/{selectionOutline,exportFrame,planExport,stackLayers,bandTiles,toPixelBlock,soloDisplay,stageDisplay}.ts`; tests `tests/mosaic/export/{exportFrame,planExport,bandTiles,toPixelBlock,soloDisplay}.test.ts`.

**Contract:**
```ts
export function selectionOutline(selection: Selection, skycells: Skycell[]): Vec2[]; // area: its polygon densified along great circles (densifyPolygon, EXPORT_EDGE_SAMPLES); skycells: every cell's corners; none: []
export function exportFrame(outline: Vec2[], pixelDeg: number, level: number): OverlayView; // pixelDeg: the coadds' L0 pixel
export function planExport(request: ExportRequest, outline: Vec2[], pixelDeg: number, mixFilters: FilterId[]): ExportPlan;
export function stackLayers(plan: ExportPlan, colours: Record<FilterId, Vec3>): StackLayer[];
export function bandTiles(frameSize: Vec2, y: number, tilePx: number): PixelWindow[];
export function toPixelBlock(rgba: Float32Array, size: Vec2, channels: 1 | 3): PixelBlock;
export function soloDisplay(display: MosaicDisplay, filter: FilterId): MosaicDisplay;
export function stageDisplay(display: MosaicDisplay, stage: RenderStage): MosaicDisplay; // the composite's row, or soloDisplay
```

**Behaviour:**
- `exportFrame`: the centre is the outline's mean unit vector, as [ra, dec]. Rotation 0, dpr 1. Each outline vertex
  goes through the AIT of `lib/projection.wesl` (a CPU twin exists in `tools/seamCheck`; port its maths, do not import
  tools) into frame pixels. The pixel at the centre is `pixelDeg × 2^level` (export level = data level), which fixes `fovDeg` for a
  width. The size is the vertices' bounding box in px, rounded up, and the frame stays centred on the outline's centre
  (the box grows to stay symmetric).
- `planExport`: stages are `mixFilters` less `request.skipped`, in `mixFilters` order, then `{ kind: 'composite' }`.
  `baseName` is `roman_<ra 4 dp>_<dec 4 dp signed>_L<level>`. `tilePx` is `EXPORT_TILE_PX`.
- `stackLayers`: the filter stages bottom to top, each with `colours[filter]`.
- `bandTiles`: windows of `tilePx` across the frame's width at row `y`, `tilePx` high (less at the bottom edge), the last one narrower.
- `toPixelBlock`: `round(clamp(v, 0, 1) × 65535)`, NaN → 0. Three channels read rgb, interleaved; one channel reads r.
- `soloDisplay`: the spec's field list, built field by field (no `...display`), so a new `MosaicDisplay` field fails
  the typecheck here. Identities from `utils/display/display.constants.ts` (`TONE_IDENTITY` with
  `monotoneTangents`, `SATURATION_IDENTITY`, `LOCAL_CONTRAST_IDENTITY`, `CHROMA_IDENTITY`), gain 1. The kept layer:
  that filter's `LayerParams` with `group: 0, luminance: 0`.

- [x] Test `exportFrame: an equatorial box is 0.055″ per px at its centre at L0, 0.44″ at L3`: pixelDeg 1.5277777e-5 (the skycell cdelt), the four corners of a 0.1° box centred on (ra 10, dec 0). At L0 the size is 6546 × 6546 (0.1 / 1.5277777e-5 = 6545.5, rounded up); at L3, 819 × 819. The frame pixel next to the centre is 0.055″ (L3: 0.44″) from it, hand-computed through the AIT to 1e-6″.
- [x] Test `exportFrame: north is up and east is left`: the outline vertex with the largest dec lands in the top row half and the one with the largest ra in the left half.
- [x] Test `planExport: stages are the unskipped filters in mix order, then the composite`: mix `[F062, F106, F158]`, skipped `[F106]` → `[F062, F158, composite]`.
- [x] Test `planExport: skipping every filter leaves the composite`.
- [x] Test `bandTiles: the tiles of every band cover a 5000 × 3000 frame exactly once`: tilePx 2048, a coverage grid counts 1 everywhere.
- [x] Test `toPixelBlock quantises and clamps`: values `[0, 1, 0.5, −0.2, NaN, 1.3]` → `[0, 65535, 32768, 0, 0, 65535]`; one channel reads r only (g and b set to 0.9 change nothing).
- [x] Test `soloDisplay keeps the filter's input fields`: from a two-filter row with a background offset, a plane, fade 2 and a stretch, the solo of F158 keeps `stretch`, `offsets`, `planes`, `fade`, and F158's `sky`, `spread`, `gain`, `sigmas`, `measured`.
- [x] Test `soloDisplay is one white group with the finish at identity`: `layers` is F158 alone with group 0, luminance 0; `groupWeights` `[[1, 1, 1]]`; `colormap` null; `balance` null; `gain` 1; `tone.contrast` 1 with a straight curve; `saturation` (1, 0); `localContrast` compress 0, detail 1; `chroma.radius` 0.
- [x] Test `soloDisplay is idempotent`.
- [x] No test for `selectionOutline`, `stackLayers`, `stageDisplay`: one-line selections the saga test exercises.
- [x] Verify. Commit.

### Task 6: Tile margins and tile chunks · review: yes

**Files:** create `utils/display/frame/{windowMargin,renderWindow}.ts`, `utils/mosaic/export/exportChunks.ts`; test `tests/mosaic/export/exportChunks.test.ts`.

**Contract:**
```ts
/** The farthest any spatial pass reads, in frame device px: the larger of the colour noise and coverage fill blurs' reach. */
export function windowMargin(view: OverlayView, display: MosaicDisplay): number;
/** `tile` grown by windowMargin per side, clamped to the frame (chroma's phase keeps the coarse grid at any origin). */
export function renderWindow(tile: PixelWindow, view: OverlayView, display: MosaicDisplay): PixelWindow;
/** Every chunk of `level` the frame views touch, for coadds of `filters`, each once. */
export function exportChunks(scene: OverlayScene, frameViews: FrameView[], level: number, filters: FilterId[]): ChunkKey[];
```

**Behaviour:** a blur's reach is the box (one coarse texel), the Gaussian's taps (read the tap count off
`shaders/lib/blur.wesl` and `blur/chromaBoxFragment.wesl`), and the bilinear read (one texel), times the factor.
The coverage fill always runs (`COVERAGE_FILL_ARCSEC`); the colour noise blur only while its radius > 0. Local
contrast's base window brings its own pad (Task 2), so it adds nothing here. `exportChunks` reads
`visibleChunks(manifest, windowView(view, window), level)` per frame view, for coadds with a manifest whose filter is
in `filters`. `renderWindow` is pinned by Task 7's `tile-seams`, not by a unit test.

- [x] Test `exportChunks: a filter stage wants only its filter's chunks`: a scene of two coadds (F106, F158) with hand-built manifests; filters `[F158]` → only F158 keys.
- [x] Test `exportChunks: a chunk two frame views both touch is listed once`.
- [x] Test `exportChunks: tiles of a rotated, high-dec frame want every chunk the whole frame shows`: frame at dec 60°, rotation 25°, fov wide enough to span several chunks; the union over a 3 × 2 tiling's `renderWindow`s ⊇ the chunks with a pixel projecting inside the frame (`visibleChunks` of the whole frame over-reaches to its diagonal circle) (`windowView` keeps the frame's rotation at a shifted centre, so a corner chunk could drop).
- [x] Verify. Commit.

### Task 7: The tile reader and the seam check · review: yes

**Files:** create `services/tileReader/createTileReader.ts`; create `tools/gpuCheck/page/checks/tile/{tileSeamCheck,tileSeamCheck.constants}.ts`; modify `tools/gpuCheck/gpuCheck.constants.ts` (`PAGE_CHECKS`), `tools/gpuCheck/README.md`.

**Contract:**
```ts
/** An offscreen renderer on its own device (requestGpuDevice) and its own textures; rgba32float output. */
export async function createTileReader(): Promise<TileReader>;
```

**Behaviour:** `read(scene, frame, tile)` renders `frame` (its `window` is the caller's `renderWindow`) through `createOverlayRenderer(device, 'rgba32float')` onto a target of that window's size
(`RENDER_ATTACHMENT | COPY_SRC`, label `export-output-target`, reused while the size holds), copies the tile's region
(origin `tile.origin − window.origin`) to a mappable buffer (rows padded to 256 B), and returns the unpadded rgba.
`destroy` destroys the device. `opacity` 1 and `inspect` `CLIP_INSPECT_OFF` come from the caller.

**gpu-check** (`checks/tile/tileSeamCheck.ts`, through `createFrameRenderer` and `checkDraws`, onto `rgba32float`,
read back with `page/harness/readTexture.ts` and a row size for 16 B texels). The frame is 640 × 384 at a fov where
the 20″ fill gives a factor ≥ 4, with a display of local contrast (radius 20″, compress 0.5, detail 1.5), colour
noise (radius 10″), balance on, and members whose coverage is partial along one edge (so the fill matters).

| case | passes when |
| --- | --- |
| `tile-seams` | the frame rendered whole, and as 3 × 2 tiles each rendered over `renderWindow` and cropped, agree within 2⁻¹⁰ per channel at every pixel |
| `tile-seams-control` | the same tiles rendered with no margin (window = tile) differ from the whole frame by more than 2⁻¹⁰ somewhere within the margin of an inner edge: the check bites |

- [x] The two cases pass; every other gpu-check case unchanged.
- [x] No unit test for the reader: GPU and readback; `tile-seams` and the Task 15 smoke cover it.
- [x] Verify. Commit.

### Task 8: The TIFF set · review: yes

**Files:** create `utils/mosaic/export/encoding/icc/{sRGB-v4.icc,sRGB-v4.icc.LICENSE.md,icc.constants.ts}`, `utils/mosaic/export/encoding/tiff/{tiffLayout,tiffSetEncoder,photoshopScript}.ts`, `photoshopScript.jsx` (the template, imported `?raw`), `tiff.constants.ts`; tests `tests/mosaic/export/encoding/{tiffSetEncoder.test.ts,coverOnce.ts}` (`coverOnce`: a test helper that replays an encoder over synthetic slices and counts every byte's writes).

**Contract:**
```ts
/** One TIFF's fixed bytes (header, IFD, out-of-line values) and where its pixel data starts. */
export function tiffLayout(size: Vec2, channels: 1 | 3, rowsPerStrip: number): { header: Uint8Array; dataStart: number; fileSize: number };
export function tiffSetEncoder(plan: ExportPlan, stack: StackLayer[]): Encoder;
/** The stacking script: the template with the file names, the stack bottom to top and each hue filled in. */
export function photoshopScript(plan: ExportPlan, stack: StackLayer[]): string;
```

**The profile:** (owner ruling after the Task 8 review: the grey TIFFs embed `sGrey-v4.icc` from the same repo, CC0, as `SGREY_ICC`; the composite and the PSB embed `SRGB_ICC`.) Download `sRGB-v4.icc` from saucecontrol's Compact-ICC-Profiles (CC0), commit it unchanged, and write `sRGB-v4.icc.LICENSE.md` with its source URL, commit or release, licence text and the date fetched. If the licence is not CC0 or public domain as found, use the ICC's sRGB v4 profile under its redistribution terms and record those. `icc.constants.ts` exports `SRGB_ICC: Uint8Array` (the file's bytes: a Vite `?inline` import decoded once, or a pure base64 decoder if `utilsPurity` objects to a global). It is in its own folder because `encoding.constants.ts` (Task 10) imports the encoders, and the encoders import the profile.

**Layout:** the spec's TIFF table (little-endian, 14 IFD entries in tag order, one strip per band; ICCProfile 34675 UNDEFINED holds `SRGB_ICC`, out of line at an even offset). Files:
`<baseName>_<filter>.tif` per filter stage, `<baseName>_composite.tif`, `<baseName>.jsx` (one fixed placement of
the UTF-8 script). A slice is placed by a `Record<RenderStage['kind'], …>` row: one write of `block.data`'s bytes at
`dataStart + y · width · channels · 2` in that stage's file.

**Script:** ExtendScript, run by File › Scripts › Browse. It opens the composite TIFF and, bottom to top, places each
filter TIFF as a layer (Screen), adds a solid-colour fill of its hue clipped to it (Multiply, through ActionManager),
moves the composite layer to the top and hides it. It assigns no profile: the TIFFs carry sRGB. It finds its files beside itself
(`File($.fileName).parent`). Hues go in as 0–255 numbers from `StackLayer.rgb`.

- [x] Test `tiffSetEncoder writes every byte of every file exactly once` (`coverOnce`): a 5 × 3 frame, tilePx 2, two filters.
- [x] Test `tiff: a grey 3 × 2 file reads back as 16-bit greyscale`: an independent IFD reader in the test reads width 3, height 2, BitsPerSample 16, SamplesPerPixel 1, Photometric 1, Compression 1, and strip offsets/counts that sum to 12 bytes from `dataStart`. A slice of known samples reads back at those offsets, little-endian.
- [x] Test `tiff: the composite reads back as 16-bit RGB with BitsPerSample [16, 16, 16]`.
- [x] Test `tiff: tag 34675 holds the sRGB profile`: in both a grey and an RGB file, the independent reader finds tag 34675, type UNDEFINED, count `SRGB_ICC.length`, and the bytes at its offset equal `SRGB_ICC`. The coverage test above already counts those bytes once.
- [x] Test `photoshopScript names the filter files bottom to top in mix order and the composite once`: string order of the file names, and each hue's 0–255 triple appears.
- [ ] Owner step (in Task 15's smoke): the script builds the stack in Photoshop.
- [x] Verify. Commit.

### Task 9: The PSB · review: yes

**Files:** create `utils/mosaic/export/encoding/psb/{psbLayout,layerRecord,soCoDescriptor,bigEndianPlanes,psbEncoder}.ts`, `psb.constants.ts`; test `tests/mosaic/export/encoding/psbEncoder.test.ts`.

**Contract:**
```ts
/** Every section's offset and length, and each layer's channel planes' offsets, for this stack and frame. */
export function psbLayout(plan: ExportPlan, stack: StackLayer[]): PsbLayout; // PsbLayout in @types/mosaic/export/encoding/
export function layerRecord(layer: PsbLayer): Uint8Array;                    // PsbLayer: rect, channels, blend, clipping, flags, name, extra blocks
export function soCoDescriptor(rgb: Vec3): Uint8Array;                       // the 'SoCo' tagged block's payload
export function bigEndianPlanes(block: PixelBlock): Uint8Array[];            // one big-endian plane per channel (de-interleaved)
export function psbEncoder(plan: ExportPlan, stack: StackLayer[]): Encoder;
```
`PsbLayout` and `PsbLayer` are two more files in `@types/mosaic/export/encoding/` (8 entries).

**Layout:** the spec's PSB table, every length field marked u64 there is 8 bytes. The image-resources section holds one block, resource 1039 with `SRGB_ICC` (Task 8's constant). Big-endian throughout. Layers bottom
to top: per stack layer, the grey pixel layer (`scrn`, clipping 0, flags 0, rect = frame, channels 0/1/2) and its fill
layer (`mul `, clipping 1, `SoCo` of the layer's hue as 0–255 doubles). Then the composite (`norm`, flags `0x02`,
rect = frame, channels 0/1/2). (Task 14 aligned this with Photoshop: −1 on every pixel layer, 40 B blending ranges, flags 0x08/0x18/0x0a, `SoCo` before `luni`, an unpadded `Lr16` length; the spec's PSB section is current.) Channel data in record order; each channel `compression 0` then `height × width × 2` B.
Merged image: `compression 0`, then R, G, B planes. Placement by stage-kind row: a filter band's one plane goes to
its layer's three planes (three writes of the same bytes); a composite band's three planes go to the hidden layer and
to the merged image (six writes). The fill layer's rect, channels and descriptor are this task's reading of the
Adobe PSD specification, settled against the owner's fixture in Task 14.

- [x] Test `psbEncoder writes every byte of every file exactly once` (`coverOnce`): 5 × 3 frame, tilePx 2, two filters.
- [x] Test `psb: header and section lengths of a two-filter 3 × 2 PSB`: bytes 0–25 = `8BPS`, 0x0002, six 0, 0x0003, height 2, width 3, 0x0010, 0x0003. Colour mode length 0; image resources length `12 + SRGB_ICC.length` padded to even (hand-written as that expression, not a number); layer and mask length (u64) = the hand-computed total, layer info length (u64) 0, global mask length 0, then `8BIM` `Lr16` and its u64 length. Work every number out by hand in the test's comments.
- [x] Test `psb: layer records are bottom to top with their blend, clipping and visibility`: parse the records back. Order grey F062, fill F062, grey F158, fill F158, composite; keys `scrn`, `mul `, `scrn`, `mul `, `norm`; clipping 0, 1, 0, 1, 0; composite flags bit 1 set.
- [x] Test `psb: a filter band lands big-endian in its layer's three planes`: sample 0x1234 at pixel (1, 0) of F158 reads 0x12 0x34 at plane offset + 2 in each of the three planes.
- [x] Test `psb: image resource 1039 holds the sRGB profile`: from byte 34, `8BIM`, 0x040F, `00 00`, u32 `SRGB_ICC.length`, then bytes equal to `SRGB_ICC` (and a zero pad byte if its length is odd). The coverage test counts them once.
- [x] Test `psb: a composite band lands in the hidden layer and the merged image`: rgb (0x0102, 0x0304, 0x0506) at (0, 1) reads back in both.
- [x] Test `bigEndianPlanes round-trips`: de-interleaving and swapping, then reading back with a `DataView` big-endian, returns the block's samples.
- [x] Verify. Commit.

### Task 10: Encoder dispatch and refusals

**Files:** create `utils/mosaic/export/encoding/{encoderFor,exportProblem}.ts`, `encoding.constants.ts`; test `tests/mosaic/export/encoding/exportProblem.test.ts`.

**Contract:**
```ts
export const ENCODERS: Record<ExportFormat, (plan: ExportPlan, stack: StackLayer[]) => Encoder>;
export const FILE_SIZE_CAP: Record<ExportFormat, number>; // tiffSet 2 ** 32 - 1 (classic TIFF's u32 offsets); psb Infinity
export function encoderFor(plan: ExportPlan, stack: StackLayer[]): Encoder;              // ENCODERS[plan.format]
export function exportProblem(plan: ExportPlan, files: FilePlan[]): ExportProblem | null; // frameTooLarge first, then fileTooLarge
```

- [x] Test `exportProblem refuses a TIFF of 2³² bytes and passes one of 2³² − 1`: files with those sizes (a classifier boundary: `≤`).
- [x] Test `exportProblem passes the same 2³²-byte file as a PSB`.
- [x] Test `exportProblem refuses a frame edge over EXPORT_MAX_EDGE_PX`: a 32769-wide frame → `frameTooLarge`.
- [x] Verify. Commit.

### Task 11: The file target · review: yes

**Files:** create `services/exportFiles/createExportFiles.ts`; test `tests/services/exportFiles.test.ts` (with an in-memory fake of `FileSystemDirectoryHandle` / `FileSystemFileHandle` / `FileSystemWritableFileStream`, its own file in that test folder if it passes 40 lines).

**Contract:**
```ts
/** File System Access: tiffSet picks a folder and writes into a new `<baseName>/` inside it; psb picks a file to save. */
export function createExportFiles(): ExportFiles;
```

**Behaviour:**
- `pick` calls `showDirectoryPicker({ mode: 'readwrite' })` or `showSaveFilePicker({ suggestedName: '<baseName>.psb', types: [psb] })`. It resolves null when the person dismisses the picker (`AbortError`). For tiffSet it creates the folder `<baseName>`, or, when that name is taken, the first free of `<baseName> (2)`, `<baseName> (3)`, …: it never writes into a folder it did not create. `target.name` is the name it created.
- `open(name, size)` gets the file handle (`create: true` in the job's folder; the picked handle for psb), `createWritable({ keepExistingData: false })`, `truncate(size)`.
- `writeAt` is `write({ type: 'write', position, data })`. `close` closes the stream (Chromium commits the swap here).
- `abort` aborts every open stream (the swap file goes), then removes what the target created: the `<baseName>/` folder recursively for tiffSet, and for psb the picked file (Chromium truncated it at pick; `handle.remove?.()`).

- [x] Test `abort removes the tiffSet folder the target created`: after `open` of two files and a write, `abort` leaves the parent folder as it was.
- [x] Test `a taken folder name gets the next free suffix and abort removes only the new folder`: the fake parent holds `roman_x` and `roman_x (2)` (each with a file); `pick` creates `roman_x (3)` and `target.name` is `roman_x (3)`; after `open`, a write and `abort`, `roman_x` and `roman_x (2)` and their files are untouched and `roman_x (3)` is gone.
- [x] Test `abort removes a PSB the picker created empty`.
- [x] Test `pick resolves null when the picker is dismissed` (the fake throws `AbortError`).
- [x] Verify. Commit.

### Task 12: The slice and the saga · review: yes

**Files:** create `store/export/{actions,exportSlice,export.constants,selectors,exportSaga,exportSaga.constants}.ts`, `store/export/exportSaga/{freezeExportSaga,openFilesSaga,writeBandSaga,tileChunksSaga}.ts`; modify `store/store.ts` (reducer, context), `@types/store/SagaContext.ts`, `store/@global/sagas/rootSaga.ts`, `@types/store/slices/MosaicState.ts`, `store/mosaic/mosaicSlice.ts`, `store/mosaic/mosaic.constants.ts` (initial `pixelDeg: null`), create `store/mosaic/selectors/selectAreaPixelDeg.ts`; tests `tests/store/exportSaga.test.ts`.

**Contract:**
```ts
// store/export/actions.ts
export const { exportRequestChanged, exportRequested, exportOpening, exportStarted, exportProgressed, exportFinished,
    exportCancelRequested, exportCancelled, exportFailed, exportDismissed } = exportSlice.actions;
// payloads: exportRequestChanged(Partial<ExportRequest>), exportStarted({ total, coadds }), exportPrepared({ ready }), exportProgressed({ done }),
// exportFinished({ target, files }), exportFailed({ message }); the rest none.
// store/export/export.constants.ts
export const EXPORT_INITIAL_STATE: ExportState; // request { level 2, format 'tiffSet', skipped [] }, job { kind: 'idle' }
export const EXPORT_SUPPORTED: boolean;          // import.meta.env.DEV && 'gpu' in navigator && 'showDirectoryPicker' in window
// store/export/exportSaga.constants.ts
export const EXPORT_FETCH_LANES = 4;
export const EXPORT_RESIDENT_CHUNK_LIMIT = 256;
// store/export/selectors.ts
export function selectExportRequest(state: RootState): ExportRequest;
export function selectExportJob(state: RootState): ExportJobState;
// @types/store/SagaContext.ts gains
exportFiles: ExportFiles | null;
openTileReader: (() => Promise<TileReader>) | null;
```

**Mosaic `pixelDeg`:** `MosaicState` gains `pixelDeg: number | null`, the coadds' L0 pixel in degrees. Its one writer is a `levelManifestArrived` case in `mosaicSlice` that sets `pixelScaleDeg(manifest.wcs.cd)` (every coadd shares the skycell grid, so it is never reset). `selectAreaPixelDeg` reads it. The export needs a ready mosaic, so it is set by then. No test: one assignment through an existing util.

**Reducers:** one writer per field. `exportRequestChanged` merges into `request`. `exportOpening` → opening (put right after a successful pick); `exportStarted` → running `{ done 0, total }`; `exportProgressed` → running `done`; `exportFinished` → done; `exportCancelled` → cancelled; `exportFailed` → failed; `exportDismissed` → idle. `exportRequested` and `exportCancelRequested` change nothing in the slice (sagas take them).

**Saga** (`exportSaga`: a loop of `take(exportRequested)` then `race({ job: call(runExportSaga), cancel: take(exportCancelRequested) })`; a cancel puts `exportCancelled`; a throw puts `exportFailed({ message })` in plain words with the source's reason):
1. `freezeExportSaga`: select the selection, `currentSkycellsSaga`, `currentMixSaga`, `selectMosaicDisplay(state, mix)`, `selectAreaColours`, `selectAreaPixelDeg`, `selectExportRequest`. Then `selectionOutline`, `planExport`, `stackLayers`, `encoderFor`, and the scene: `toScene(planMosaic(skycells, mix filters))`. No effect before this returns may await.
2. `exportFiles.pick(plan.format, plan.baseName)` is the first awaiting effect. Null puts `exportCancelled` and ends.
3. `openFilesSaga`: open every `encoder.files` entry, write its `fixed` placements. `openTileReader()`. Put `exportStarted({ total: bands × stages × tiles per band })`. Then fetch every coadd's manifest once it holds `plan.level` (`levelSource.builtManifest(ref, plan.level, signal)`, `?builtTo=`), putting `exportPrepared({ ready })` as each lands, into the scene (`withManifests`); no tile renders before every coadd is built. The unabortable opens come before `exportStarted` (which arms Cancel), so a cancel only interrupts abortable work; the running state still shows while manifests build levels.
4. For each band (`y` step `tilePx`), for each stage: for each tile of `bandTiles`, compute `window = renderWindow(tile, view, stageDisplay)` once. `tileChunksSaga` fetches the stage's missing chunks over `frameViews(view, window, stageDisplay.localContrast)` at `plan.level`, for the stage's filters (every mix filter for the composite). At most `EXPORT_FETCH_LANES` in flight, each on the job's `AbortController`. It uploads each, then evicts past `EXPORT_RESIDENT_CHUNK_LIMIT` (`touchResident`, the tile's own chunks protected). Then `reader.read(scene, { view: plan.frame, window, display: stageDisplay, opacity: 1, inspect: CLIP_INSPECT_OFF }, tile)` and `toPixelBlock` into the band buffer at the tile's x. Then `writeBandSaga` writes every `encoder.place(slice)` write to its sink. Put `exportProgressed` per tile.
5. Close every sink; put `exportFinished({ target: target.name, files: encoder.files.map(f => f.name) })`.
6. `finally`: abort the controller, and unless finished, `target.abort()`; always `reader.destroy()`.

The band buffer is one `Uint16Array` per stage pass, reused (sized for the composite), never the whole image.

- [x] Test `a finished export writes every byte of every file once and closes every sink`: fake level source (2 × 2-px chunks), a fake reader returning a ramp, fake files recording writes; a 1-band, 2-tile, one-filter tiffSet plan. Every file's bytes covered once; every sink closed; the last action `exportFinished` with three file names.
- [x] Test `a cancel mid-band aborts the target and destroys the reader`: dispatch `exportCancelRequested` after the first `exportProgressed`. The target's `abort` was called once, the reader's `destroy` once, the slice job is `cancelled`, and no sink was closed.
- [x] Test `a chunk the source cannot deliver fails the export with its reason`: the fake source rejects one chunk with "level 0 not built". The job is `failed` with a message containing that reason, and the target was aborted.
- [x] Test `a dismissed picker opens nothing`: `pick` resolves null. No `open`, no `openTileReader`, the job is `cancelled`.
- [x] No reducer tests: each reducer is one assignment the saga tests drive.
- [x] Verify. Commit.

### Task 13: The export section

**Files:** create `store/@global/selectors/{selectExportEstimate,selectAreaPanelShown}.ts`; create `components/AreaPanel/ExportSection/{ExportSection.tsx,ExportSection.module.css,ExportSection.constants.ts}`, `components/AreaPanel/ExportSection/ExportForm/{ExportForm.tsx,ExportForm.module.css,ExportForm.constants.ts}`, `components/AreaPanel/ExportSection/ExportJob/{ExportJob.tsx,ExportJob.module.css,ExportJob.constants.ts}`, `components/containers/areaPanel/ExportSectionContainer.tsx`; modify `components/AreaPanel/AreaPanel.tsx` (+ `exportSection: ReactNode` slot, docked between `PanelContent` and `PanelFooter`), `components/containers/areaPanel/AreaPanelContainer.tsx` (shown by `selectAreaPanelShown`; passes `<ExportSectionContainer />`).

**Contract:**
```ts
/** Memoized (createSelector) over the request, the selection, the area's skycells, mix, colours and pixelDeg. */
export const selectExportEstimate: (state: RootState) => { plan: ExportPlan; files: FilePlan[]; problem: ExportProblem | null; levels: … } | null; // null: nothing to export; levels: each level's scale, size and "builds first" (whole-branch review)
export function selectAreaPanelShown(state: RootState): boolean; // a selection, or a running export job
export type ExportSectionProps = { … }; // props-only; the container selects and dispatches
```

**Design brief** (ui-ux.md):
```
Person and job: As a person who found an area worth a picture, I need its filters and my look at full resolution so that I can finish it in Photoshop.
Surface: inside the area panel, a disclosure docked between the scrolling content and the footer; sits above MosaicStatus.
States: hidden (unsupported or a panel message); not ready (mosaic not 'ready': disabled, "Export once the mosaic has loaded");
  ideal; problem (too big: the line names the file and the fix); running (bar + "Preparing data · 3 of 12" while every coadd builds, then "Exporting · 37%", Cancel export);
  saving (close pending: "Saving files"); done ("Saved 10 files to <target>", role=status); cancelled ("Export cancelled. No files were kept.");
  failed (reason + fix, role=alert, form enabled); zero filters ticked (composite only); longest: every recipe filter ticked (list scrolls past a set height).
Actions and keys: toggle row (Enter/Space) opens/closes → focus into the form / back to the toggle; Escape inside closes it and
  stops propagation (ClearSelectionKeyContainer clears the selection on Escape); Export starts → running → Cancel export;
  closing on a result dispatches exportDismissed.
Must not cover: the selected area, the search box, the legend, the histogram, the sky's controls.
Widths: 1728 and 400; touch yes (targets 24 px, the Export button 44 px).
Out of scope: a name field (the picker renames), compression.
Report: ui-ux.md self-check, two screenshots per state, one line per check.
```

**Copy:** all six level options, L0–L5, each `L<n> · <scale>″/px · <w> × <h> px` (scale = pixelDeg × 2^n in arcsec, e.g. L0 0.055″), plus ` · builds first` when the plan's `coldBuildLevel` is coarser than the level. Format radios "TIFF folder" / "Layered PSB". The total size sits in the section header's summary (the per-file list was dropped at the owner's request). The button reads "Export".

- [x] No unit test for components (no DOM environment). `selectExportEstimate` is a composition of tested utils: no test.
- [x] Screenshots at 1728 and 400 of every state in the brief, looked at; Escape, Enter and the next shortcut tried keyboard-only in each; the ui-ux.md "Before you commit" list run.
- [x] Verify. Commit.

### Task 14: The Photoshop fixture (owner step) · review: yes

**Files:** `packages/explorer/tests/mosaic/export/encoding/fixtures/tiny16.psb` (owner supplies), modify `tests/mosaic/export/encoding/psbEncoder.test.ts`, and `psb/{layerRecord,soCoDescriptor,psbLayout}.ts` if the fixture disagrees.

**Owner:** in Photoshop, a new 4 × 2 px, 16-bit RGB document; one pixel layer named `F158` in Screen; a solid-colour fill layer of (255, 128, 0) clipped to it in Multiply; a pixel layer named `composite`, hidden, on top. Save As › Large Document Format.

- [x] Test `psb: the fill layer's record and SoCo block match Photoshop's`: parse the fixture's records. Our `layerRecord` and `soCoDescriptor` for the same layer and hue produce the same bytes (rect, channel set and lengths, blend, clipping, flags, `SoCo` payload). `luni` and any block Photoshop adds that we do not write are listed in the test as ignored, each with why.
- [x] Settle from the fixture (Task 9 review): whether Photoshop's fill layer carries a user mask (−2) or a non-empty rect, whether its pixel layers carry a −1 transparency channel and non-empty blending ranges, and flag bit 3 (0x08). Match the fixture in `layerRecord`, or list each in the test as ignored with why.
- [x] Test `psb: the Lr16 block sits where Photoshop puts it`: the fixture's layer-and-mask section reads with the same offsets our `psbLayout` gives for a 4 × 2 two-layer stack.
- [x] Verify. Commit.

### Task 15: Smoke, end to end (owner step for Photoshop)

**Files:** none (findings go to the ledger; fixes are their own commits on the task they belong to).

- [ ] A 2 × 2 block (NGC 2862, F106/F129/F158, Spread hues) at L2 as a TIFF folder: the folder holds three filter TIFFs, the composite and the script. The sizes match the estimate to the byte.
- [ ] The same as a Layered PSB.
- [ ] Cancel at ~30% of each: no folder, no file left (a pre-existing PSB picked as the target is gone: Chromium truncated it at pick).
- [ ] **Owner:** each TIFF and the PSB open in Photoshop with no missing-profile prompt, and Edit › Assign Profile shows sRGB.
- [ ] **Owner:** run the script in Photoshop: the filter layers stack as Screen with clipped Multiply fills of their hues, and the hidden composite is on top. Open the PSB: the same stack, and the merged image is the composite.
- [ ] **Owner:** the visible stack resembles the composite. Exact equality is not expected: Screen in gamma sRGB is not the explorer's combine.

---

## Definition of Done

**Deliverables:**
- Prep: `services/gpu/requestGpuDevice.ts`; `services/mosaicOverlay/createOverlayRenderer.ts` (the module's entry), `gpu/frameRenderer.ts`, `gpu/sceneDraws.ts`; `services/skyOverlay/` with `createMosaicOverlay` and `loop/frameLoop.ts`; `frameRig` on the renderer; the 80 B View with `window`; `PixelWindow`, `FrameView`, `RenderFrame`, `fullWindow`, `windowView`; window-aware `contrastFrame`, `chromaFrame`, `frameViews`; the three room moves.
- Export: the types under `@types/mosaic/export/`; `planExport`, `exportFrame`, `selectionOutline`, `stackLayers`, `soloDisplay`, `stageDisplay`, `bandTiles`, `toPixelBlock`, `exportChunks`, `windowMargin`, `renderWindow`; `SRGB_ICC` (with its licence file), `tiffSetEncoder`, `photoshopScript`, `psbEncoder`, `encoderFor`, `exportProblem`; `createTileReader`; `createExportFiles`; the `export` slice and `exportSaga`; `ExportSection` with `ExportForm` and `ExportJob`, and its container.
- gpu-check: `tile-seams`, `tile-seams-control`.

**Observable behaviours (smoke):**
- The export section's toggle opens and closes with Enter and Escape. Escape inside it never clears the selection.
- Changing the level, a filter tick or the format updates every file size and the total at once. A too-big TIFF disables Export and says why.
- Export opens the folder picker (TIFF folder) or the save picker (Layered PSB). Dismissing it changes nothing. Exporting the same area twice into one folder writes `<name> (2)` and leaves the first untouched.
- The progress bar advances band by band; Cancel export stops it and leaves no file or folder.
- Clearing the selection mid-export keeps the panel and its progress on screen; the export finishes.
- The written sizes equal the estimate. The TIFFs open in Photoshop as 16-bit; the script builds the stack; the PSB opens as the stack with the composite hidden on top.
- gpu-check and seam-check after Tasks 1 and 2 equal the baseline.

**Deferred (out of scope):**
- A production (non-DEV) export and non-Chromium browsers.
- BigTIFF, compression, 32-bit output, a custom file name field.
- TAN or any projection but AIT.
- An export of a capped selection, or before the mosaic has finished measuring.

## Design-time radar (entanglement-radar over spec and plan)

1. **`sceneDraws.record` needed the display through a closure** the draft told the builder to remember. Now `record(source, m, display)` takes it.
2. **The tile edge had two homes** (`plan.bandRows` and `EXPORT_TILE_PX` for tile widths). Now one field, `plan.tilePx`.
3. **The saga and the reader each derived the render window**, so what was fetched and what was drawn could drift. Now the saga computes `renderWindow` once and passes it as the frame's window (Task 12), and the reader only crops (Task 7).
4. Kept, as essential: the area panel stays up while a job runs (`selectAreaPanelShown`), because a frozen job outlives its selection; and a PSB entry is always removed on abort, because Chromium truncates a picked file at pick (Task 11 review; the earlier "only when empty before" never fired).
