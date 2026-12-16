# Area export — design

Export the selected area for finishing in Photoshop: 16-bit filter layers and the finished composite, written
offscreen tile by tile, as a TIFF folder with a stacking script or as one layered PSB.

`E/` is `packages/explorer/src/`. `file:line` citations are as of main `8acc057` (the output histogram, #26, merged).

## Intent and why

As a person who has found an area worth a picture, I need the area's data at full resolution, one layer per
filter plus the look I tuned, so that I can finish it in Photoshop the way NASA's image processors do.

The explorer can show an area in colour but cannot hand it over. A screenshot is 8-bit, screen-sized and flattened.
Photoshop finishing needs 16 bits, every filter on its own layer and the area at the data's own resolution. That
means up to 15k px on an edge at L0 (3 × 3 skycells of 4800 core px each), far more than one GPU target or one in-memory image.

## Goals

- G1. The person picks a level (L0, the data's own 0.055″ pixel, through L5), the filters, and one of two formats, and sees the total
  size before anything is written.
- G2. **tiffSet:** a folder holding one 16-bit greyscale TIFF per chosen filter, one 16-bit RGB TIFF of the composite,
  and a Photoshop script that stacks the filter TIFFs as Screen layers tinted by each filter's hue, with the composite
  on top and hidden.
- G3. **psb:** one layered 16-bit PSB (version 2). One Screen layer per filter, each with a solid-colour fill of its
  hue clipped to it in Multiply; the composite as a hidden top layer; the composite as the merged image.
- G4. The export renders offscreen, tile by tile, writes as it goes, and never holds the whole image.
- G5. It shows progress and can be cancelled. Cancelling, or a failure, leaves no files behind.
- G6. The live view is untouched: gpu-check and seam-check read identical to baseline after each prep commit.

## Non-goals

- A production (non-DEV) export. The float levels come from the dev server's `LevelSource`, which is null outside
  DEV (`E/store/store.ts:28-30`), so the export is DEV-only.
- Browsers without WebGPU or writable file handles (`createWritable`): the section stays hidden there.
- A TAN projection, or any projection but the existing AIT.
- Compression, BigTIFF, and 32-bit output.
- An export of a capped selection, or of a mosaic that has not finished measuring.

## Anti-goals

- No second copy of the frame's pass list. The export, the live frame loop and gpu-check's `frameRig` encode one.
- No export path that shares the live view's device, textures or chunk residency: an export never evicts what the
  person is looking at, and a long export never stalls the frame loop.
- No partial file on disk after a cancel or a failure.
- No image-sized buffer in memory: one band of one stage at a time.

## Approaches considered

- **A. tiffSet.** Plain TIFFs any tool reads, plus a JSX script that builds the stack in Photoshop. Simple to
  encode. The stack exists only after the person runs the script, and the TIFFs carry no layer structure.
- **B. PSB.** One file that opens as the finished stack. It needs our own encoder (no browser library writes 16-bit
  layers), and each filter costs three raw planes (a layer in an RGB document is RGB) plus a PackBits transparency plane of a
  few bytes per row, so it is about 2.7× tiffSet's size.
- **C. Composite only.** One RGB TIFF. Smallest, but it hands over the look, not the data: the person cannot re-tint
  or re-balance a filter.

The owner chose **A and B, as two options of one dialog**. They share everything up to the encoder.

## Decided

1. **Projection.** The existing AIT (`shaders/lib/projection.wesl`), centred on the selection, north up (rotation 0,
   east left). It is flat to about 0.1 px at a 15k px edge, so no TAN path. Export level L is data level L.
   The frame's pixel at its centre is the coadds' own pixel times `2^level`: `pixelScaleDeg(manifest.wcs.cd)` (the
   skycell cdelt, 1.5278e-5° = 0.055″, shared by every coadd), never a hard-coded figure. The mosaic slice records it
   from the first manifest that arrives (`pixelDeg`), so the estimate and the export read one home. The coadds draw
   from the chosen level.
2. **The frame's extent** is the bounding box, in the export frame, of the selection's own outline: the drawn box's
   polygon densified along its great-circle edges (`EXPORT_EDGE_SAMPLES` per edge, since near a pole an edge bows past
   its corners) for an `area` selection, the clicked skycells' corners for a `skycells` one (`selectionOutline`).
3. **Filter layers carry the stretch only.** A filter layer is a solo render: the frozen display row reduced to that
   one filter, coloured white, every finish field at its identity, so it renders grey (`soloDisplay`, below). The
   composite is the frozen row unchanged and draws every filter of the recipe, exported or not.
4. **Freeze at start.** The display row, the hues and the scene are read once when the export starts. Measured stats,
   offsets and planes exist only for the current selection, and the person may change the selection or recipe
   while the export runs. The job does not follow those changes.
5. **Output values.** The output pass's own encoding (sRGB, after finish and white cores) at opacity 1 with clip
   inspect off, onto an `rgba32float` target, read back and quantised to 16 bits on the CPU
   (`round(clamp(v, 0, 1) × 65535)`). `rgba16float` would leave about 11 bits near white. Quantising is encoding,
   not compositing, so it stays on the CPU. Every file embeds an ICC profile with the sRGB curve (`E/utils/mosaic/export/encoding/icc/`): `SRGB_ICC` in the RGB files (composite TIFF tag 34675, PSB image resource 1039), `SGREY_ICC` in the grey filter TIFFs, since Photoshop drops an RGB profile from a grey file (owner rulings).
6. **Tiling.** A tile is a pixel window of one frame. The renderer draws the tile grown by a margin that covers every
   spatial pass's reach, then the tile is cropped out of it. Bands are one tile row high (`EXPORT_TILE_PX` = 2048).
   For each band and each stage, the tiles across the band fill one reused band buffer, which goes to the encoder
   as one `BandSlice`.
7. **The PSB tint is editable.** Each filter is a grey pixel layer (`scrn`) with a `SoCo` solid-colour fill layer
   clipped to it in `mul `. That is the same stack the tiffSet script builds, so the person can re-tint in either
   format. Baking the hue into the pixels would cost the same three planes and lose the edit.
8. **Raw channel data** in both formats, so every byte's offset is known before the first band renders, and a band's
   writes are positioned.
9. **One PR**: the prep commits first, each its own commit, then the feature as additions.

## Ground preparation

Signed off by the owner: P1, P2 and R (R is forced by the folder cap and mechanical), each its own commit, in that
order, before the feature.

### Ideal shape

The renderer is a value-in, pixels-out unit: `render(frame, target)`, where a frame is a view, a pixel window of it,
a display row, an opacity and a clip inspect. It knows nothing of canvases, hosts, rAF, or where its chunks come
from. Three callers compose it: the live overlay (canvas + host + rAF + histogram polling), the export's tile reader
(own device, offscreen target, readback), and gpu-check's `frameRig` (its own quad draws).

### Verdicts

- **Renderer: bolt-on today.** `startFrameLoop` braids the pass list with the canvas (`frameLoop.ts:132-143` sizes
  it from the host; `:221` draws to `context.getCurrentTexture()`), and `frameRig.ts:119-123` copies the tail of the
  pass list (`frameLoop.ts:223-228`). An export on top would be a third copy. → P1.
- **Window: missing.** Every frame helper assumes the target is the whole view (`packView` writes no offset,
  `contrastFrame`, `chromaFrame` and `frameViews` size against `devicePx(view)`). Tiles would seam at every spatial
  pass. → P2.
- **Device: braided with the canvas.** `services/gpu/initGpu.ts` requests the device and configures a canvas in one
  call; the export needs a device with no canvas. → part of P1.
- **Module boundary.** The service-module rule (one entry per module, outsiders import only it) means the export
  cannot reach `services/mosaicOverlay/gpu/`. → P1 makes the renderer the module's entry and moves the live
  canvas loop to a module of its own.
- **Store, chunk wants, encoders: growth.** A new slice, saga and pure utils, beside the existing ones.

### P1. The renderer core

- `services/gpu/initGpu.ts` becomes `services/gpu/requestGpuDevice.ts`: adapter and device only, with the same
  two error messages. Configuring a canvas moves to the live overlay.
- `services/mosaicOverlay/gpu/frameRenderer.ts`: `createFrameRenderer(device, format)`. It holds the pipelines,
  buffers, sized targets and blur passes that `startFrameLoop` holds today, and has
  `render(frame, draws, target)`. `draws` (`FrameDraws<S>`) says what one frame view draws and how to bind it, so
  `frameRig` can feed its quad and members through the same pass list.
- `services/mosaicOverlay/gpu/sceneDraws.ts`: `FrameDraws` over an `OverlayScene`, the module's textures and meshes
  (`planDraws`, `meshes.of`, `textures.bindGroup`, `viewAnchor`/`drawBackground`, all as `frameLoop.ts:168-201`
  does today).
- `services/mosaicOverlay/createOverlayRenderer.ts` becomes the module's one entry:
  `createOverlayRenderer(device, format)` owns its textures, meshes and frame renderer, and has `uploadLevel`, `evict`,
  `retain`, `render(scene, frame, target)` and the histogram readback's `poll`/`subscribe`. It takes no
  `textures, meshes` arguments, unlike the first sketch, because the caches live inside the module the export may not
  reach into. Each caller makes its own instance, so the export never touches the live view's LRU.
- `services/skyOverlay/` (new module): `createMosaicOverlay.ts` (moved, the same `MosaicOverlay` API) and
  `loop/frameLoop.ts`. It makes the canvas, configures its context, reads the host, sizes the canvas from the frame's
  window, calls `renderer.render(scene, frame, context.getCurrentTexture())` and polls the histogram. The frame loop
  keeps only the canvas, the host, rAF and the dirty check.
- **Histogram** (merged in #26). The count is a compute pass at readback (`shaders/histogram/compute.wesl`, through
  `gpu/passes/createHistogramCount.ts`) that binds the output pass's own bind group (`gpu/passes/outputGroupLayout.ts`)
  and recomputes the colour with `shaders/output/colour.wesl::outputColour`. `gpu/histogramReadback.ts` holds the
  bins, `markDrawn`, `poll(now, encodeCount)` and `subscribe`. All of it stays inside the renderer module, next to
  the output group and screen target it reads: the frame renderer keeps the last frame's output group and size, and
  the entry's `poll(now)` calls `readback.poll(now, (e) => count.encode(e, group, size))`. The live loop polls; the
  export never does, and an unpolled renderer pays nothing for the count.
- `tools/gpuCheck/page/harness/cost/frameRig.ts` builds its `FrameDraws` from `checkQuad` and `memberBindGroup`
  and calls `createFrameRenderer(...).render`. Its `encodeFullscreen` copy of the tail goes.
- **Gate.** gpu-check (every case, `frame-cost` within noise) and seam-check identical to baseline.

### P2. The view window

- `PixelWindow = { origin: Vec2; size: Vec2 }`: device px of the frame. The whole frame's window is
  `fullWindow(view)` = origin `[0, 0]`, size `devicePx(view)`.
- The View uniform gains `window: vec4f` (64 → 80 B, `shaders/lib/projection.wesl:1-5`): a clip-space scale and
  offset that `skyToClip` (`:33-39`) applies after the AIT and the aspect, `xy · window.xy + window.zw`.
  `packView(m, view, window)` (`utils/packView.ts:6`) writes it. A window `(ox, oy, w, h)` of a `W × H` frame packs
  `(W / w, H / h, −cx · W / w, −cy · H / h)` with `cx = 2 (ox + w / 2) / W − 1` and `cy = 1 − 2 (oy + h / 2) / H`.
  The whole frame packs `(1, 1, 0, 0)`. Clip is rescaled, never re-projected, so neighbouring tiles share every
  vertex position up to f32 rounding.
- `frameViews(view, window, contrast)` returns `FrameView[]` (`{ view, window }`): the screen's, then local
  contrast's base view.
- `contrastFrame(view, window, radius)`: the base view stays the whole frame's base view (today's centre, fov and
  size, so its pixel grid is the same for every tile). Its window is the base pixels that cover the screen window
  plus the base's own pad (`LOCAL_CONTRAST_PAD_SIGMAS σ` and its size-step rounding), snapped to that grid; with less
  the whole frame would not reproduce today's base. `uvScale`/`uvOffset` map a window-local screen pixel to
  that base window's uv. For the whole frame, every value equals today's.
- `chromaFrame(view, window, radius)`: the coarse grid is anchored at the frame's origin (texel t spans frame px from
  t · f). Its `phase` is the window origin mod f; the box passes fill coarse texel t from window px t · f − phase, so
  any window origin keeps the frame's grid. The target holds ⌈(phase + size) / f⌉ texels, and window px p reads
  coarse coordinate (p + phase) / f. For the whole frame (phase 0) it equals today's.
- `devicePx(view)` stays the frame's size, used for scale. Targets are sized by `window.size`.
- `windowView(view, window)`: the `OverlayView` a window covers, for `visibleChunks`/`planDraws`/`targetLevel`
  (centre the window centre's sky position, rotation the frame's, fov and size the window's). It returns the
  view itself for the whole window, so the live view's chunk wants and draw plans are unchanged.
- The renderer sizes each frame view's targets from its window, and `planDraws` reads `windowView`.
- Callers: `frameLoop`, `streamLevelsSaga` and `wantedFrameChunks` pass `fullWindow(view)`. gpu-check and seam-check
  (`projectionCheck`, `contrastCheck`, `accumulateOnce`, `groupOnce`, `chromaOutput`, `frameRig`, `seamPage`) pass
  the whole window too. The projection probe's View binding grows to 80 B.
- **Gate.** gpu-check and seam-check identical to baseline. A new gpu-check case pins seam-freeness
  (`tile-seams`, under "Tests").

### R. Room under the folder cap (12 entries)

After #26, `store/`, `@types/store/` and `components/containers/` hold 12 entries each, and the
export needs one more in each (`store/export/`, `ExportState`, `ExportSectionContainer`). Three `git mv`s with
importers rewritten:

- `store/hooks.ts` → `store/@global/hooks.ts`.
- The slice states `@types/store/*State.ts` (all but `RootState`) → `@types/store/slices/`. `.claude/rules/one-symbol-per-file.md`
  and `store-layout.md` name the new folder.
- The area panel's containers (`AreaPanelContainer`, `FilterChartContainer`, `MosaicStatusContainer`,
  `ProcessingRecipeRowContainer`, `StepEditorContainer`) → `components/containers/areaPanel/`.

No behaviour change, no new test.

## Contracts

### Rendering (P1, P2)

```ts
/** @types/overlay/frame/PixelWindow.ts — a rectangle of a frame, in its device px. */
export type PixelWindow = { origin: Vec2; size: Vec2 };
/** @types/overlay/frame/FrameView.ts — one view a frame draws, and the window of it that lands on its targets. */
export type FrameView = { view: OverlayView; window: PixelWindow };
/** @types/overlay/frame/RenderFrame.ts — one render: the frame `view`, the `window` of it the target holds, how to draw. */
export type RenderFrame = {
    view: OverlayView;
    window: PixelWindow;
    display: MosaicDisplay | null; // null draws nothing (coverage 0), as the live loop does before setDisplay
    opacity: number;
    inspect: ClipInspect; // utils/mosaic/histogram/histogram.constants.ts: CLIP_INSPECT_OFF
};
/** services/mosaicOverlay/@types/FrameDraws.ts — what one frame view draws, grouped by colour group, and how to bind it. */
export type FrameDraws<S> = {
    plan(frameView: FrameView, display: MosaicDisplay): S[][];
    record(source: S, m: Mat3, display: MosaicDisplay): OverlayDraw;
    mesh(source: S): Pick<GpuMesh, 'offsets' | 'uv' | 'indices' | 'indexCount'>;
    bindGroup(source: S, layout: GPUBindGroupLayout, records: GPUBuffer): GPUBindGroup;
};
export function createFrameRenderer(device: GPUDevice, format: GPUTextureFormat): {
    /** The output pass's group 0 layout; the count pipeline shares it. */
    outputLayout: GPUBindGroupLayout;
    /** Encodes the passes onto `encoder`; the caller submits (frame-cost times them by wrapping the encoder). */
    render<S>(frame: RenderFrame, draws: FrameDraws<S>, target: GPUTexture, encoder: GPUCommandEncoder): void;
    /** The count pass over the last rendered frame (its output group and screen size); a no-op before one. */
    encodeCount(encoder: GPUCommandEncoder, count: ReturnType<typeof createHistogramCount>): void;
};
export function createOverlayRenderer(device: GPUDevice, format: GPUTextureFormat): {
    uploadLevel(chunk: F16Chunk): void;
    evict(keys: ChunkKey[]): void;
    retain(owners: Set<string>): void;
    render(scene: OverlayScene, frame: RenderFrame, target: GPUTexture): void;
    poll(now: number): void;
    subscribe(listener: (histogram: OutputHistogram) => void): () => void;
};
export function packView(m: Mat3, view: OverlayView, window: PixelWindow): Float32Array<ArrayBuffer>; // 20 floats
export function windowView(view: OverlayView, window: PixelWindow): OverlayView;
```

**Renderer guarantee.** For any tile `W` inside a frame, rendering `renderWindow(W, frame, display)` and cropping
`W` out of it equals the `W`-crop of a whole-frame render, within half-float rounding.
`renderWindow` grows `W` by `windowMargin`: the farthest any spatial pass reads, which is the larger of the colour
noise and coverage fill blurs' reach (box, Gaussian taps to 3σ and the bilinear read, in coarse texels times the
factor). Local contrast's base window brings its own pad. The grown window is clamped to the frame, so an outer
tile sees the same edge as the whole render; chroma's phase keeps the coarse grids on the frame's at any origin (a
snap to both factors' common multiple was rejected: coprime factors give windows past the texture limit).

### Export

All in `E/@types/mosaic/export/` unless noted.

```ts
export type ExportFormat = 'tiffSet' | 'psb';
/** The person's choices (intent). `skipped` rather than a filter list, so every filter of a new area starts ticked. */
export type ExportRequest = { level: number; format: ExportFormat; skipped: FilterId[] };
export type ExportJobState =
    | { kind: 'idle' }
    | { kind: 'opening' } // picked; files and the GPU reader opening (Cancel not armed yet)
    | { kind: 'running'; done: number; total: number } // tiles
    | { kind: 'done'; target: string; files: string[] }
    | { kind: 'cancelled' }
    | { kind: 'failed'; message: string };
export type RenderStage = { kind: 'filter'; filter: FilterId } | { kind: 'composite' };
/** What one export renders and writes; pure output of planExport. */
export type ExportPlan = {
    format: ExportFormat;
    level: number;
    baseName: string; // `roman_<ra>_<dec>_L<level>`, from the frame centre
    frame: OverlayView; // the whole picture: AIT at the outline's centre, rotation 0, dpr 1, size in px
    stages: RenderStage[]; // the exported filters in recipe order, then the composite
    tilePx: number; // EXPORT_TILE_PX: a tile's edge and a band's rows; the last band and tile may be shorter
};
/** Bottom to top in recipe order; built once by stackLayers and read by both encoders. */
export type StackLayer = { filter: FilterId; rgb: Vec3 }; // sRGB 0–1, the area's hue for the filter
export type ExportProblem = 'fileTooLarge' | 'frameTooLarge';
/** E/@types/mosaic/export/encoding/ */
export type PixelBlock = { width: number; height: number; channels: 1 | 3; data: Uint16Array }; // row-major, interleaved
export type BandSlice = { stage: RenderStage; y: number; block: PixelBlock }; // a full-width band of one stage
export type Placement = { offset: number; bytes: Uint8Array };
export type FilePlan = { name: string; size: number; fixed: Placement[] };
export type FileWrite = Placement & { file: string };
export type Encoder = { files: FilePlan[]; place(slice: BandSlice): FileWrite[] };
/** E/@types/mosaic/export/files/ */
export type FileSink = { writeAt(offset: number, bytes: Uint8Array): Promise<void> };
export type ExportDelivery = 'picked' | 'download';
export type ExportTarget = {
    name: string; // the folder or file the person picked, or the download, for the done line
    delivery: ExportDelivery;
    open(name: string, size: number): Promise<FileSink>; // creates, preallocates (truncate)
    finish(): Promise<string[]>; // closes every sink, hands a download over; the names the person gets
    abort(): Promise<void>; // aborts every open sink and removes every entry this target created
};
export type ExportFiles = {
    deliveries: Record<ExportFormat, ExportDelivery>; // detected once; the format labels and `pick` read it
    pick(format: ExportFormat, baseName: string): Promise<ExportTarget | null>;
};
/** E/@types/mosaic/export/TileReader.ts — an offscreen renderer on its own device. */
export type TileReader = {
    uploadLevel(chunk: F16Chunk): void;
    evict(keys: ChunkKey[]): void;
    read(scene: OverlayScene, frame: RenderFrame, tile: PixelWindow): Promise<Float32Array>; // renders frame.window, returns tile's rgba (tile ⊂ frame.window)
    destroy(): void;
};
```

Pure functions (`E/utils/mosaic/export/`, frame maths in `E/utils/display/frame/`):

- `selectionOutline(selection, skycells): Vec2[]` and `exportFrame(outline, pixelDeg, level): OverlayView`.
- `planExport(request, outline, pixelDeg, mixFilters): ExportPlan`.
- `stackLayers(plan, colours: Record<FilterId, Vec3>): StackLayer[]`.
- `soloDisplay(display, filter): MosaicDisplay`. It keeps the input fields (`stretch`, `combine`, `offsets`,
  `planes`, `fade`, and the filter's `LayerParams` with `group` 0 and `luminance` 0). The colour fields become one
  white group: `groupWeights [[1, 1, 1]]`, `colormap null`, `luminance 0`, `chroma` identity, `balance null`. The
  finish fields go to their identities: `gain 1`, tone, saturation, local contrast. It builds the row field by
  field, never by spread, so a new `MosaicDisplay` field fails the typecheck here until someone classifies it. The
  look's input-level trims (background, star softness) live in `sky` and `stretch` already, so a solo keeps them.
  Its finish-level trims go with the finish.
- `bandTiles(frameSize, y, tilePx): PixelWindow[]`, `windowMargin(view, display): number`,
  `renderWindow(tile, view, display): PixelWindow`, `exportChunks(scene, frameViews, level, filters): ChunkKey[]`,
  `toPixelBlock(rgba, size, channels): PixelBlock`.
- `encoderFor(plan, stack): Encoder` dispatches by `ENCODERS[plan.format]`. `exportProblem(plan, files)` refuses
  files over `FILE_SIZE_CAP[format]` (tiffSet: 2³² − 1 bytes, classic TIFF; psb: none) and a frame edge over
  `EXPORT_MAX_EDGE_PX` (32768: one composite band at 2048 rows is then ≤ 400 MB).

**Encoder property** (the test both encoders share): for any plan, the fixed placements plus the placements of
every stage's every band cover every byte of every file exactly once.

### TIFF (little-endian, one file per stage)

| offset | field |
| --- | --- |
| 0 | `II`, 42 (u16), IFD offset 8 (u32) |
| 8 | IFD: count (u16), 14 entries of 12 B in tag order, next IFD 0 (u32) |
| after IFD | out-of-line values in tag order, each at an even offset: BitsPerSample `[16,16,16]` (RGB only), XResolution, YResolution, StripOffsets[n], StripByteCounts[n], the ICC profile (`SRGB_ICC`'s bytes) |
| data | rows top to bottom, uncompressed, chunky; one strip per band (`RowsPerStrip` = `tilePx`) |

Entries: ImageWidth 256 LONG, ImageLength 257 LONG, BitsPerSample 258 SHORT (1 or 3), Compression 259 = 1,
PhotometricInterpretation 262 = 1 (grey, BlackIsZero) or 2 (RGB), StripOffsets 273 LONG ×n, SamplesPerPixel 277 = 1
or 3, RowsPerStrip 278 LONG, StripByteCounts 279 LONG ×n, XResolution 282 and YResolution 283 RATIONAL 72/1,
PlanarConfiguration 284 = 1, ResolutionUnit 296 = 2, ICCProfile 34675 UNDEFINED (count = the profile's length,
value = its offset; `ICC_BY_CHANNELS[channels]`: `SGREY_ICC` for 1, `SRGB_ICC` for 3). A band's bytes are its block's `data` as is (the host is
little-endian), written at `dataStart + y · width · channels · 2`.

The script (`<baseName>.jsx`, a fixed placement) opens the composite TIFF, adds each filter TIFF as a layer bottom to
top in recipe order (Screen, with a solid-colour fill of its hue clipped in Multiply), moves the composite layer to
the top, and hides it. The TIFFs carry the profile, so the script assigns none. It finds its files beside itself (`File($.fileName).parent`).
File names: `<baseName>_<filter>.tif`, `<baseName>_composite.tif`, `<baseName>.jsx`, in a folder `<baseName>/`
created inside the folder the person picks. If that name is taken, the target appends " (2)", " (3)" and so on
(never overwrites), and `abort()` removes only the folder this job created.

### PSB (big-endian, version 2)

| section | content |
| --- | --- |
| header (26 B) | `8BPS`, version 2, 6 zero bytes, channels 3, height u32, width u32, depth 16, mode 3 (RGB) |
| colour mode data | length u32 = 0 |
| image resources | length u32 = 12 + the profile's length padded to even; one block: `8BIM`, id u16 1039 (ICC Profile), name (empty Pascal string padded to even: `00 00`), data length u32, `SRGB_ICC`'s bytes, a zero pad byte if odd |
| layer and mask info | length **u64**; layer info length u64 = 0; global layer mask info length u32 = 0; tagged block `8BIM` `Lr16`, length **u64** unpadded as Photoshop writes it, then zero bytes to a multiple of 4; the layer-and-mask length counts them |
| `Lr16` payload | layer count i16; the layer records bottom to top; then every layer's channel data in record order |
| merged image data | compression u16 = 0; the composite's R, G, B planes, each `height × width × 2` B |

Layers, bottom to top: per exported filter in recipe order, a grey pixel layer (rect = frame, channels −1, 0, 1, 2,
blend `scrn`, clipping 0, flags 0x08) and a fill layer (empty rect, channels −1, 0, 1, 2 of 2 B each, no user mask,
`SoCo` with the filter's hue before `luni`, blend `mul `, clipping 1, flags 0x18). Then the composite (rect = frame,
channels −1, 0, 1, 2, blend `norm`, flags 0x0a: hidden). Every pixel layer carries −1 (0xffff) as Photoshop writes it, as PackBits (compression 1: a u32 byte count per row,
then each row's 2·w bytes of 0xff as runs of 128, so a row is 2·⌈2w / 128⌉ B and the plane is fixed bytes);
a bottom layer without one opens as the Background and loses Screen and its clipped fill.
A layer record: rect (4 × i32), channel count u16, per channel id i16 and length **u64** (2 + data), `8BIM`, blend
key, opacity 255, clipping, flags, filler, extra-data length u32 (mask 0, blending ranges 40 B as Photoshop writes them (5 × `0000ffff 0000ffff`), Pascal
name padded to 4, then `SoCo` for a fill layer, then `luni`).
A colour channel's data: compression u16 = 0, then `height × width × 2` B (the −1 plane is the PackBits one above). A filter band is byte-swapped once and written to
its layer's three colour planes, with 0xffff to its −1 plane. A composite band is de-interleaved and swapped, then
written to the hidden layer's planes and to the merged planes.
The fill layer's rect, channel set, flags, block order and `SoCo` bytes, the blending ranges and the `Lr16` length are
pinned against a tiny 16-bit PSB the owner saved in Photoshop (`tests/.../fixtures/tiny16.psb`). Our one difference:
no −2 user mask on the fill (Photoshop omits it too when "Add Default Masks on Fill Layers" is off).

**The profiles.** Two ICC blobs in the repo. The RGB one is `E/utils/mosaic/export/encoding/icc/sRGB-v4.icc`, with
`sRGB-v4.icc.LICENSE.md` beside it naming its source and licence. The candidate is `sRGB-v4.icc` from
saucecontrol's Compact-ICC-Profiles (CC0, under 1 KB); the ICC's own sRGB v4 profile is the fallback, under its
redistribution terms. The grey one is `sGrey-v4.icc` from the same repo (CC0), with its own `.LICENSE.md`: a grey profile on the
sRGB curve, so a filter TIFF opens colour-managed and matches the composite. `icc.constants.ts` exports `SRGB_ICC`
and `SGREY_ICC`; the PSB is all RGB and reads `SRGB_ICC`.

**Sizes.** A 15k² export (about 3 × 3 skycells at L0) with 8 filters is about 13.6 GB as PSB (each filter three raw planes, the composite six, the transparency planes 64 MB in all) and
about 5 GB as tiffSet. Both show before export.

### Store and saga

- Slice `export` (`E/store/export/`): `ExportState = { request: ExportRequest; job: ExportJobState }`. One writer each:
  `exportRequestChanged(Partial<ExportRequest>)` writes `request`; the job actions write `job`.
- Actions: `exportRequestChanged`, `exportRequested`, `exportOpening`, `exportStarted({ total, coadds })`, `exportPrepared({ ready })`, `exportProgressed({ done })`,
  `exportFinishing({ delivery })`, `exportFinished({ target, files, delivery })`, `exportCancelRequested`, `exportCancelled`, `exportFailed({ message })`,
  `exportDismissed` (back to idle when the section closes on a result).
- The area comes from the selection, which has one home, so `exportRequested` carries nothing. The saga selects the
  selection, the request, the mix, the hues and the display row.
- Context: `exportFiles: ExportFiles | null` and `openTileReader: (() => Promise<TileReader>) | null`, both null
  unless `EXPORT_SUPPORTED` (DEV, WebGPU and `FileSystemFileHandle.createWritable`; `store/export/export.constants.ts`,
  read by `store.ts`; the container reads `exportFiles` from `store.ts`).
- Two targets behind `ExportFiles`, chosen per format by feature detection (`PICKER_NAME`), never by browser:
  - Picked (Chromium with File System Access): a folder of TIFFs or a saved PSB, as before.
  - Download (Brave by default, Firefox, Safari): one file in the origin's private file system (OPFS
    `exports/`), streamed band by band like the picked path, then handed over as an `<a download>` of its `File`.
    A TIFF set is one stored zip64, its files under `<baseName>/` as in a picked folder (`zipContainer`: each entry's local header and data in open order, its CRC-32
    run as its in-order writes arrive, the headers and directory written at finish); a PSB is the file itself.
  - Cleanup: cancel or failure aborts the stream and removes the copy. A handed-over copy stays until the next
    export picks: Chromium cancels a download whose file is removed under it (headless check, 2026-12-16).
- `exportSaga`: on `exportRequested`, race `runExportSaga` against `exportCancelRequested`.
  1. Freeze: the selection, outline, mix, hues, display row and the mosaic's `pixelDeg`; `planExport`, `stackLayers`, `encoderFor`.
  2. Pick the target (`exportFiles.pick`) as the first effect after the selects: Chromium needs the click's user
     activation, and nothing before the picker awaits. A dismissed picker puts `exportCancelled`.
  3. Open every file (preallocated) and write its fixed placements; fetch the scene's manifests once each holds the chosen level (every coadd built before the first tile);
     open a tile reader.
  4. For each band, for each stage: for each tile across the band, fetch its chunks (`exportChunks` over
     `frameViews` of the tile's render window (`renderWindow`, computed once and passed to the reader as the frame's
     window, so what is fetched is what is drawn), at the level, for the stage's filters; at most `EXPORT_FETCH_LANES` in
     flight, on the job's `AbortController`), upload them, evict past `EXPORT_RESIDENT_CHUNK_LIMIT` (`touchResident`,
     the tile's own chunks protected), read the tile and copy it into the band buffer. Then hand the band to
     `encoder.place`, write every placement, and put progress.
  5. Put `exportFinishing({ delivery })`; `target.finish()` closes every sink (and hands a download over); put
     `exportFinished({ target, files, delivery })`.
  6. `finally`, on cancel or failure: abort the fetches, `target.abort()`, `reader.destroy()`.
- A chunk the source cannot deliver fails the job with the source's reason (a missing level would draw a hole).

## UI

Person and job: as above (Intent).

**Place.** Inside the area panel, which owns "the selected area and how it looks". An export section docks between
the scrolling content and the footer, so it stays in reach however long the step list is, and it never covers the
selected area. Its first row is its own toggle: collapsed, one line ("Export" with the current level and total
size); open, the form. No modal: nothing is lost by leaving it.

Layouts considered: (1) a section at the end of the scrolling content, out of sight behind the steps; (2) a footer
button that swaps the panel's content for an export view, which hides the look being exported; (3) the docked
disclosure. (3), because the person tunes the look and exports from one place, with both in view.

**States.**
- Hidden: not `EXPORT_SUPPORTED`, no WebGPU, or a message stands in for the panel's parts.
- Not ready: the mosaic is loading or measuring. The section shows "Export once the mosaic has loaded" and the
  Export button is disabled.
- Ideal: a level select (all six, L0–L5; each option "L2 · 0.22″/px · 3 600 × 3 600 px"), the area's filters as checkboxes in recipe
  order with their hue swatch (all ticked), format radios ("TIFF folder", or "TIFF set (.zip)" where it downloads; "Layered PSB") and the Export button; the
  section header's summary gives the level and the total size.
- Problem: a line above the button says what is too big and what to change ("The composite
  would be 6.2 GB; a TIFF holds 4 GB. Pick a coarser level or Layered PSB."). The button is disabled.
- Running: a progress bar with words ("Exporting · 37%"; a band is an internal unit, never shown), after "Preparing data · 3 of 12" while every coadd builds to the export's level first (the bar follows the same count), and "Cancel export". The form is disabled.
- Finishing: "Saving files" (picked) or "Handing the download to your browser" (download).
- Done: "Saved 10 files to roman_…" or "Your browser is downloading roman_….zip" (`role="status"`).
- Cancelled: "Export cancelled. No files were kept."
- Failed: the reason and the fix beside the button (`role="alert"`), the form enabled again.
- Zero filters ticked: allowed; the export holds the composite (and the script).
- Longest content: every filter of the recipe ticked (seven today, more later). The list scrolls inside the section
  past a set height.

**Keys.** Enter or Space on the toggle opens and closes the section. Escape with focus inside closes it and returns
focus to the toggle. It must not reach `ClearSelectionKeyContainer`, which clears the selection on Escape. Enter on
the Export button starts.

**Selection changes while running.** The job is frozen and runs on. The area panel stays on screen while a job
runs (`selectAreaPanelShown`: a selection, or a running job), so its progress and Cancel never vanish.

**Components** (create-component skill, ui-ux.md): `components/AreaPanel/ExportSection/` (the disclosure and the
states), with `ExportForm/` and `ExportJob/` under it; `components/containers/areaPanel/ExportSectionContainer.tsx`;
`AreaPanel` gains an `exportSection` slot.

## Tests

Per testing.md: hand-computed values, round trips and independent properties; no restated constants.

- **Encoders:** the coverage property for each format (the profile's bytes included); the TIFF's tag 34675 and the
  PSB's resource 1039 hold exactly the profile for their channels (`SGREY_ICC` grey, `SRGB_ICC` RGB, colour space `GRAY`/`RGB `); a tiny TIFF parsed by an independent reader in the test
  (on-disk format); the PSB's header, section lengths and records against a hand-computed table; a band's samples
  land big-endian in the right planes; after the owner's fixture lands, the `SoCo` and fill-layer bytes equal
  Photoshop's.
- **Planner and frame:** the frame's centre pixel is the given coadd pixel × 2^level and north is up (hand-computed);
  stages are the chosen filters in recipe order, then the composite; `exportProblem` at exactly 2³² − 1 bytes passes
  and at 2³² refuses (a classifier boundary); bands × tiles cover the frame exactly once.
- **soloDisplay:** idempotent; keeps the filter's input fields and stretch; one white group with every finish field
  at identity.
- **Frame maths (P2):** `packView` windows (hand-computed, above); two overlapping tiles map a shared frame pixel
  to the same base-frame position (`contrastFrame`) and the same coarse texel (`chromaFrame`); `windowView` of the
  whole window is the view itself.
- **`toPixelBlock`:** 0 → 0, 1 → 65535, 0.5 → 32768, below 0 → 0, NaN → 0, one channel reads R.
- **Saga:** with fake files, reader and source, a finished job writes every byte once and closes every sink; a
  cancelled job aborts the target and the reader; a failed chunk puts `exportFailed` with its reason; a dismissed
  picker opens nothing. With a fake folder handle: a taken folder name gets the next free " (n)" suffix, and `abort()`
  removes only the folder the job created.
- **gpu-check:** `tile-seams`: a frame with local contrast, colour noise, the coverage fill and balance on, rendered
  whole and as tiles through `renderWindow`, equal within 2⁻¹⁰ per channel. `tile-seams-control`: the same tiles with
  margin 0 differ by more than that, so the check bites.
- **Preps:** gpu-check and seam-check identical to baseline after P1 and after P2.

## Risks

- **Slow first export of a cold area.** A coadd built only to its previews (`coldBuildLevel`, `planMosaic.ts`)
  lacks L0–L2. The export asks every manifest `?builtTo=<level>` before the first tile: the levels route answers a
  set that holds the level at once and builds the rest down (BUILD_LIMIT at a time) before answering, where a plain
  manifest ask answers the partial pyramid so the view keeps drawing previews. The job line counts coadds ready
  ("Preparing data · n of m"), then tiles; it never drops back. The level option says "builds first" when the
  plan's `coldBuildLevel` is coarser than the level.
- **Margin cost at L0.** The coverage fill's 20″ is σ ≈ 364 px at 0.055″/px (chroma factor 182), so the margin is
  about 1460 px per side. A 2048 tile renders a ~4.96k window (under the 8192 texture limit), about 885 MB of targets on the export device, and about 5.9× the tile's pixels drawn. At L1 the margin
  halves (~730 px, a ~3.5k window, ~440 MB). If the device refuses, lower `EXPORT_TILE_PX`; a fill drawn from a
  coarser view of its own would remove the cost and is out of scope here.
- **Per-window draw culling is not seam-tested.** `tile-seams` draws through `checkDraws`, whose plan ignores the
  window; `sceneDraws`' culling (`planDraws` over `windowView`) is covered only on the fetch side (`exportChunks`'
  cover test) and by the smoke. The GPU tolerance sits at 0.63 of 2⁻¹⁰ on Apple metal-3; another GPU may run closer.
- **PSB correctness.** A wrong offset or a wrong `SoCo` byte makes Photoshop refuse the file or drop the fill. The
  coverage property, the hand table and the owner's fixture are the three guards. Photoshop is the final check (DoD).
- **Closing a multi-GB file.** Chromium writes to a swap file and moves it on `close()`, which can take a while for
  13 GB. Progress shows "Saving" until close resolves.
- **A pre-existing PSB.** The save picker can point at an existing file. The person confirms "Replace", and Chromium
  truncates it to 0 bytes at pick, so `abort()` always removes the entry (`handle.remove`, Chromium-only; where it is
  missing an empty file stays).

## Left to the builder

- The JSX's ActionManager code for the clipped solid-colour fill, checked by running the script in Photoshop.
- The exact `windowMargin` tap counts from the blur shaders, pinned by `tile-seams`.
- Whether `exportChunks` reuses `wantedChunks` with an explicit level or `visibleChunks` directly.
- The fill layer's channel set (empty rect, or frame rect with a user mask), settled by the owner's fixture at Task 14.
- How `icc.constants.ts` loads the blob (a Vite `?inline` import decoded once, or a pure base64 decoder if
  `utilsPurity` objects to a global). Fall back to the v2 compact profile if Photoshop misreads v4.
- Tuning `EXPORT_TILE_PX`, `EXPORT_FETCH_LANES` and `EXPORT_RESIDENT_CHUNK_LIMIT` on the owner's machine.
