# Colour, the proper way Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: `superpowers:subagent-driven-development`, under [`sdd-execution.md`](../conventions/sdd-execution.md) (decided; no other method). Steps use checkbox syntax. Written per [`plan-style.md`](../conventions/plan-style.md): contract code yes, implementation code no.

**Goal:** a Roman field reads as a finished image: true LRGB with every mixed filter keeping its hue, a proper bicolour from two filters, no colour grain, no large-scale cast, white star cores with coloured halos, and six plain look controls. A press bench measures each field against NASA's release per region, to catch defects. We are making art: the bench guides and flags; the eye decides.

**Architecture:** luminance stops being a colour group and becomes a per-layer weight summed into one target by the group passes (no luminance pass). `balanceWeights` synthesises a channel no group feeds. A `chroma` step fades colour under the weakest group's SNR in the resolve and blurs it as a ratio of blurs at half resolution or coarser before the output; a pixel missing some colour groups takes its hue from its neighbourhood through a second, wider pass of the same blur. A `gradient` step subtracts one plane per filter, fitted from the edges strips beside the seam offsets and drawn as a per-draw plane in chunk uv. A required `look` step holds six trims folded over the display row `mosaicDisplay` builds. The preview pyramid's mask files feed a saturation weight, and the output pass draws saturated cores white once, after the chroma recombine. `tools/pressBench` renders each press field framed on NASA's image and scores it in Python.

**Tech stack:** present only (TS, React, Redux Toolkit, redux-saga, vitest, WebGPU/WGSL, Playwright via `tools/shot/launchGpuChromium.ts`). The bench adds Python 3 with numpy, scipy, scikit-image and Pillow (`tools/pressBench/requirements.txt`), outside CI. No new npm dependency.

**Spec:** [`../../specs/completed/2026-12-14-colour-proper-way-design.md`](../../specs/completed/2026-12-14-colour-proper-way-design.md). Its "Ground preparation" section lists prep 0–3 (Tasks 1–4 here), each its own commit, before the feature.

## Global constraints

- **Starts on a new branch off `main` after `feat/preview-pyramid` merges.** It needs the pyramid's mask files (Task 17) and `EDGE_BIN` 40 edges (Task 13). `file:line` citations are as of `73ad32a`; after the merge, find them by symbol.
- `type` aliases, never `interface`. No barrels. One symbol per file in `utils/` and `@types/`. Constants in `<thing>.constants.ts` (Python: `<thing>.constants.py`). Comments per [`comments.md`](../conventions/comments.md): every new exported type gets its multi-line doc comment. Store layout per `tests/conventions/`.
- **Folder cap 12.** Task 1 makes room; put nothing new into a folder that holds 12 after it (`@types/store`, `@types/levels`, `utils/color`, `utils/levels`, `components`, `tests/color`, `tests/processingRecipe`, `tests/sagas` stay at 12: modify only). `packages/data/src/devServer/levels/` is full: Task 17 modifies `levelRoutes.ts`, adds nothing.
- **`frameLoop.ts` is 214 of 250 lines.** Task 10's chroma upkeep goes in `gpu/chromaPasses.ts` (create), which calls `blurPasses`; the loop gains only its call sites.
- **Byte layouts live in one place:** `overlayShaders.constants.ts`'s header comment. Every task that changes a record or target updates that table in the same commit, and `packDisplay.test.ts` pins the offsets the WGSL reads.
- Tests per [`testing.md`](../conventions/testing.md): hand-computed expectations, no restated constants, no mirrors. Explorer tests in `packages/explorer/tests/<area>/`, data tests in `packages/data/tests/<area>/`. Run one file with `npx vitest run <path>`. No DOM test environment: components are checked in the browser.
- **GPU proof.** The shaders have no unit test: `npm run gpu-check -- --url http://[::1]:<port>` is their test (`tools/gpuCheck/README.md`), and `npm run seam-check -- --url …` is the owner's seam acceptance (`tools/seamCheck/README.md`). Both need the dev server, the API and a GPU. A new check case goes into the README's table in the same commit. Leave the dev server running.
- **The by-eye gate (owner: "we're creating art here").** Every task that changes what a preset looks like ends with: `npm run shot` at each affected preset's fixed view (spec "Before/after per preset"), on `main` and on the branch, the pairs put in front of the controller, who judges them as images (mood, depth, colour harmony, how stars and dust read) and shows them to the owner. From Task 21 on, the bench's defect table rides beside them. A metric that moved toward NASA's numbers never overrides an image that got worse, and a preset may differ from NASA's on purpose.
- Read [`ui-ux.md`](../conventions/ui-ux.md) before Task 16. Browser checks run headless with GPU Chromium and log the renderer.
- **Every task's last step:** `npm run typecheck`, the targeted tests and `npx prettier --check .` are clean, then commit.

## File map

```
packages/shared/src/@types/processingRecipe/
  StepParams.ts                                                  (modify: + chroma, gradient, look)
  steps/{input,colour,finish}/                                   (new folders, Task 1: the 12 step types move)
  steps/input/GradientStep.ts, steps/colour/ChromaStep.ts, steps/finish/LookStep.ts   (new)
  steps/colour/LuminanceStep.ts                                  (modify: 'mix')
packages/explorer/src/
  processingRecipes/steps/{input,colour,finish}/                 (new folders, Task 1)
  processingRecipes/steps/input/gradientStep.constants.ts, colour/chromaStep.constants.ts, finish/lookStep.constants.ts (new)
  processingRecipes/look.constants.ts                            (new: LOOK_MACROS, STAR_KNEE_FIELD)
  processingRecipes/processingRecipes.constants.ts               (modify: registry rows)
  processingRecipes/presets/*.json                               (modify, Tasks 12, 14)
  @types/mosaic/display/{MosaicDisplay,AnchorLayer,LayerGroups,ToneParams}.ts (moved, Task 1; modified later)
  @types/mosaic/BackgroundPlane.ts                               (new)
  @types/overlay/{BlurFrame (new),ContrastFrame,LayerParams}.ts (modify)
  @types/processingRecipe/editor/FieldSpec.ts                    (modify: unlistedNote)
  utils/display/frame/{contrastFrame,frameViews,devicePx,frame.constants}.ts (moved, Task 1)
  utils/display/frame/chromaFrame.ts                                     (new)
  utils/display/{luminanceWeights,applyLook}.ts                  (new)
  utils/display/{mosaicDisplay,display.constants}.ts             (modify)
  utils/color/{balanceWeights,layerColours}.ts, utils/display/layerGroups.ts (modify)
  utils/filters/widestFilter.ts                                  (new)
  utils/seams/backgroundPlanes.ts                                (new)
  utils/processingRecipe/drawnRecipe.ts                          (modify)
  utils/processingRecipe/luminanceFilter.ts                      (delete)
  store/mosaic/{actions,mosaicSlice,mosaic.constants,mosaicSaga.constants}.ts (modify: planes)
  store/mosaic/measureSaga/measureBatchSaga.ts                   (modify)
  store/mosaic/mosaicSaga/streamLevelsSaga.ts                    (modify)
  store/processingRecipe/selectors/selectLocalContrast.ts        (delete)
  store/@global/selectors/{selectMosaicDisplay,selectAreaColours}.ts (modify)
  components/FilterChart/{FilterChart.tsx,FilterBand/FilterBand.tsx}, components/containers/FilterChartContainer.tsx (modify)
  components/processingRecipe/StepFields/StepFields.tsx          (modify)
  components/processingRecipe/LookRow/                           (new, Task 16, if its own component)
  services/levelSource/levelSource.ts                            (modify: mask)
  services/mosaicOverlay/shaders/blur/{blur,contrast,chroma}.wgsl (new / moved)
  services/mosaicOverlay/shaders/{accumulate,anchor,composite,resolve,output,pixel}.wgsl, overlayShaders.constants.ts (modify)
  services/mosaicOverlay/gpu/{blurPasses,chromaPasses,encodeFrame,frameLoop,pipelines,viewTargets,outputBindGroup,textures,createAnchorPass}.ts
  services/mosaicOverlay/utils/{packDisplay,planDraws,drawBackground,packBlurFrame}.ts (packContrast renamed; drawBackground new)
  services/mosaicOverlay/@types/{DrawPlan,FramePasses,OverlayDraw,SizedTargets}.ts (modify)
  services/mosaicOverlay/mosaicOverlay.constants.ts              (modify)
packages/data/src/
  devServer/levels/levelRoutes.ts, levelsPlugin.ts               (modify: mask route)
  utils/codec/decodeMaskChunk.ts                                 (new)
  @types/levels/F16Chunk.ts                                      (modify: mask)
tools/gpuCheck/                                                  (cases, Tasks 2–19)
tools/seamCheck/                                                 (modes chroma, gradient)
tools/pressBench/                                                (new, Tasks 20–21)
packages/docs/adrs/0002-recipe-as-data.md                        (modify, Task 19)
```

---

## Ground preparation (own commits, first)

### Task 1: Folder room

**Files:** move (git mv, imports rewritten, no other change):
- `packages/shared/src/@types/processingRecipe/steps/*.ts` → `steps/input/{Background,Normalise,Fade,Stretch}Step.ts`, `steps/colour/{Colour,Combine,Luminance,Balance}Step.ts`, `steps/finish/{LocalContrast,Tone,Saturation,Display}Step.ts`.
- `packages/explorer/src/processingRecipes/steps/*.constants.ts` → the same three subfolders, by the same split.
- `services/mosaicOverlay/shaders/contrast.wgsl` → `shaders/blur/contrast.wgsl`.
- `@types/mosaic/{MosaicDisplay,AnchorLayer,LayerGroups,ToneParams}.ts` → `@types/mosaic/display/`.
- `utils/display/{contrastFrame,frameViews,devicePx}.ts` → `utils/display/frame/`; the constants only they read (`LOCAL_CONTRAST_TAPS`, `LOCAL_CONTRAST_MIN_PX`, `LOCAL_CONTRAST_SIZE_STEP`, `ARCSEC_PER_DEG`, and `LOCAL_CONTRAST_PAD_SIGMAS`, which `overlayShaders.constants.ts` also imports) → `utils/display/frame/frame.constants.ts`.
- `packages/explorer/tests/levels/{neighbourPairs,pairOffset,solveDense,solveOffsets}.test.ts`, `seams.helpers.ts` → `tests/levels/seams/`; `tests/display/contrastFrame.test.ts` → `tests/display/frame/`.
- `packages/explorer/tests/color/{filterHitSpans,layoutFilterChart,imagingFilters}.test.ts` → `tests/color/filters/` (Task 7's `widestFilter` test lands beside them).

**Why:** each source folder above holds 12 entries, the cap `tests/conventions/folderSize.test.ts` enforces, and Tasks 2–18 add files to each. The new folders nest inside the folder they leave (`@types/mosaic/display/`, `utils/display/frame/`, `tests/levels/seams/`, `tests/display/frame/`, `tests/color/filters/`), because `src/@types/`, `src/utils/` and `tests/` hold 12 entries too (as built: the draft's top-level `@types/display/`, `utils/frame/`, `tests/{seams,frame,filters}/` would have overflowed them). The step split follows the GPU passes: per filter (accumulate), colour (composite and resolve), finish (output).

- [x] No new test: moves only. The folder-size and filename tests are the check.
- [x] `npm run gpu-check` passes unchanged (the shader string imports moved).
- [x] Verify (typecheck, full vitest, `npx prettier --check .`). Commit.

### Task 2: One Gaussian kernel for every blur

**Files:** `services/mosaicOverlay/shaders/blur/{blur.wgsl (create), contrast.wgsl}`, `shaders/overlayShaders.constants.ts`, `gpu/{blurPasses,pipelines,frameLoop}.ts`, `utils/packContrast.ts` → `utils/packBlurFrame.ts`, `@types/overlay/BlurFrame.ts` (create), `@types/overlay/ContrastFrame.ts`, `utils/display/frame/contrastFrame.ts`, `shaders/pixel.wgsl` (the `Contrast` struct → `BlurFrame`), `shaders/output.wgsl`, `mosaicOverlay.constants.ts` (`LOCAL_CONTRAST_BYTES` → `BLUR_FRAME_BYTES`), `tools/gpuCheck/page/checks/frame/contrastCheck.ts`, `tools/gpuCheck/page/harness/*` (callers).

**Contract:**
```wgsl
// blur.wgsl — the including shader defines `fn blurTap(at: vec2i) -> vec4f` and binds `frame: BlurFrame` at g0 b0.
fn blur(pos: vec2f, along: vec2i) -> vec4f;            // normalised by nothing: Σ g · tap, cut at PAD_SIGMAS σ
@fragment fn fs_blurDown(@builtin(position) pos: vec4f) -> @location(0) vec4f; // tap = the source texel
```
```ts
/** A blur's row (32 B): a screen pixel p reads the blurred target at uv p · uvScale + uvOffset; σ in target pixels. */
export type BlurFrame = { uvScale: Vec2; uvOffset: Vec2; sigmaPx: number };
/** Local contrast's frame: the base view it draws, and the row its blur and the output read. */
export type ContrastFrame = BlurFrame & { view: OverlayView };
export function blurPipelines(device: GPUDevice, acrossWgsl: string, format: GPUTextureFormat): GPURenderPipeline[];
/** Across binds the frame row at 0, then `sources` from 1 in order; down binds the row and across's target. */
export function blurPasses(device, pipelines, frameBuffer: GPUBuffer, sources: GPUBindingResource[], target: { format: GPUTextureFormat; size: Vec2 }): FullscreenPass[];
```
`BlurFrame` is the row both blurs pack (`packBlurFrame`); only local contrast has a view of its own, so `ContrastFrame` adds it and `chromaFrame` returns a bare `BlurFrame`. `contrast.wgsl` keeps its across tap (log luma × coverage) and drops its `fromDisplay` branch (`contrast.wgsl:17`).

As built: `blur.wgsl` declares the frame row and both entry points; each module's `blurTap` bounds its own source, so the down module is `blur.wgsl` + `shaders/blur/texelTap.wgsl` (the pass-through tap), and the target is a `services/mosaicOverlay/@types/BlurTarget.ts`. The WGSL cut is `BLUR_REACH_SIGMAS`, injected from `LOCAL_CONTRAST_PAD_SIGMAS`.

- [x] No new test. `gpu-check`'s four `contrast-*` cases pass unchanged.
- [x] `seam-check`'s `contrast` mode passes on both fields.
- [x] Verify. Commit.

### Task 3: The per-draw background is a plane in chunk uv · review: yes

**Files:** `services/mosaicOverlay/shaders/{accumulate.wgsl,overlayShaders.constants.ts}`, `utils/packDisplay.ts`, `utils/drawBackground.ts` (create), `@types/OverlayDraw.ts`, `gpu/frameLoop.ts`, `tests/overlay/{packDisplay,drawBackground}.test.ts` (modify / create), `tools/gpuCheck/gpuCheck.constants.ts` and harness (callers of `OverlayDraw`).

**Contract:**
```ts
/** The per-draw inputs of one Layer record. `background` is (constant, d/du, d/dv), MJy/sr, subtracted as
 * c + d/du · (u − ½) + d/dv · (v − ½) over the chunk's interior uv. */
export type OverlayDraw = { anchor: Vec3; filter: FilterId; background: Vec3; level: number };
export function drawBackground(display: MosaicDisplay, source: DrawSource): Vec3; // today: [offsets[fileSetName] ?? 0, 0, 0]
```

**Layer record (48 B), after this task:**

| field | offset |
| --- | --- |
| anchor vec3f | 0 |
| padding (Task 5: luminance) | 12 |
| background vec3f | 16 |
| sky, spread, filterGain | 28, 32, 36 |
| stretchSigma, fadeSigma | 40, 44 |

Accumulate evaluates `dot(layer.background, vec3f(1.0, uv - 0.5))` at both sites (the subtraction, and `rawAt` for the saturated value, `accumulate.wgsl:32` and `:37`).

- [x] Test `drawBackground is the coadd's offset with no slope` (offsets `{a: 0.3}` → `[0.3, 0, 0]`; a coadd without an offset → `[0, 0, 0]`).
- [x] Test `packDisplay writes a draw's background at bytes 16–27 and leaves 12 as padding` (it pins the WGSL's layout).
- [x] `gpu-check` passes unchanged; `seam-check` passes all five modes on both fields (identical pixels).
- [x] Verify. Commit.

### Task 4: One reader for the base view · review: yes

**Files:** `store/mosaic/mosaicSaga/streamLevelsSaga.ts`, delete `store/processingRecipe/selectors/selectLocalContrast.ts`, `tests/sagas/streamLevelsSaga.test.ts` (modify if it mocks the selector).

**Behaviour:** the saga's `contrast` comes from `selectMosaicDisplay(state, yield* currentMixSaga()).localContrast` at both reads (`streamLevelsSaga.ts:157`, `:192`), the same row `followDisplaySaga` hands the overlay. `localContrastOf` keeps its one caller, `mosaicDisplay`.

- [x] No new test here: the readers cannot disagree until Task 15, which adds the case that tells them apart. The existing streaming cases pass.
- [x] Verify. Commit.

---

## Core colour

### Task 5: Luminance becomes a weight · review: yes

**Files:** `@types/overlay/LayerParams.ts`, `@types/mosaic/display/{LayerGroups,AnchorLayer}.ts`, `utils/color/layerColours.ts`, `utils/display/{layerGroups,mosaicDisplay,anchorLayers}.ts`, delete `utils/processingRecipe/luminanceFilter.ts`, `store/@global/selectors/selectAreaColours.ts`, `components/containers/FilterChartContainer.tsx`, `components/FilterChart/{FilterChart.tsx,FilterBand/FilterBand.tsx}`, `services/mosaicOverlay/@types/{DrawPlan,FramePasses,SizedTargets}.ts`, `utils/{planDraws,packDisplay}.ts`, `gpu/{encodeFrame,frameLoop,viewTargets,pipelines}.ts`, `mosaicOverlay.constants.ts`, `shaders/{accumulate,anchor,resolve,pixel}.wgsl`, `shaders/overlayShaders.constants.ts`, tests `tests/{processingRecipe/layerColours,display/layerGroups,display/mosaicDisplay,overlay/planDraws,overlay/packDisplay}.test.ts`, `tools/gpuCheck/page/checks/frame/{groupsCheck,groupsCheck.constants,balanceCheck,balanceCheck.constants}.ts`, `tools/gpuCheck/@types/LuminanceCase.ts`, harness `groupOnce.ts`.

**Contract:**
```ts
export type LayerParams = { filter: FilterId; group: number; luminance: number; sky: number; spread: number; gain: number; measured: boolean; sigmas: number[] };
export type LayerGroups = { groupOf: Record<FilterId, number>; colours: Vec3[] };
export type AnchorLayer = { group: number; luminance: number; p50: number; low: number; spread: number; sigma: number };
export type DrawPlan = { groups: DrawSource[][] };
export function layerColours(colour: ColourStep, mix: MixLayer[]): Record<FilterId, Vec3>;
export function layerGroups(colours: Record<FilterId, Vec3>, mix: MixLayer[]): LayerGroups;
```
`FramePasses` loses `luminanceCount`; `LUMINANCE_GROUP_CODE` and `LUMINANCE_TARGET`'s own pass go. `FilterChart` loses its `luminance` prop; `FilterBand`'s no-hue case is the colour map alone.

**Layouts (update the header table):**
- Layer record: `luminance` f32 @12 (the layer's weight in the luminance target, 0 = none).
- Anchor record (storage, 48 B stride): weight vec3f @0, group i32 @12, sky @16, low @20, spread @24, stretchSigma @28, luminance @32. `ANCHOR_RECORD_BYTES` 48.
- Luminance target (rgba16float): r Σ w·n, g Σ w, b Σ w·softness, a 0 (Task 18).

**Frame:**
- `encodeFrame`'s clear pass clears the composite pair **and** the luminance target. Per group: accumulate into `[members (clear), luminance (load)]`, then composite as today. The `sumInto(frame.luminance, …)` tail goes.
- Accumulate returns a second output, `layer.luminance · memberSample(…)` (`@location(1)`).
- The anchor pass's luminance anchor is Σ luminance · anchorSample over every record, no sentinel `continue`.
- `resolveColour` drops its "luminance alone draws grey" branch (`select(l, mix(y, l, d.lumAmount), sum.a > 0.0)` → `mix(y, l, d.lumAmount)`), and `fs_resolve` its `!lumLanded` guard: every luminance filter is now hued and drawn in its group, so luminance cannot land where colour did not.
- Until Task 8, `mosaicDisplay` sets weight 1 on the luminance step's filter when it is drawn and mixed, 0 elsewhere.

*As built:* `SizedTargets` and `viewTargets` needed no change: the luminance target keeps its size and format, only its writer moved into the accumulate pass. The gpu-check harness's `accumulateOnce` binds a scratch luminance target so its single-target cases keep running.

- [x] Test `the luminance filter keeps its hue` (layerColours: F106/F129/F158 under hues, luminance F129 on → the same three spread colours as with the step off). Delete the test that the luminance filter takes no hue. (Review: once `layerColours` took no luminance argument this test could not fail, so it went too.)
- [x] Test `mosaicDisplay weighs the luminance step's filter 1 and every other layer 0; step off weighs all 0`.
- [x] Test `packDisplay writes the luminance weight at byte 12 and an anchor's group at 12 and weight at 32, no -1 sentinel`.
- [x] Update `planDraws.test.ts`: no luminance list; every draw lands in its colour group.
- [x] GPU: rewrite the three `luminance-*` cases as hued layers: group 0 filter A at n 0.25, group 1 filter B at n 0.5 with luminance weight 1, grey weights 0.5 each, linear 0 to 1, add → `luminance-weight-amount-1` sRGB 0.7354 (luma 0.375 → 0.5), `luminance-weight-amount-half` sRGB 0.6926 (luma 0.4375), `luminance-weight-no-data` (B NaN: colour alone, 0.25 → sRGB 0.5371). Update `balance-sky-neutral-mixed` (the F146 layer now in a colour group with weight 1). 1e-3.
- [x] `seam-check`: all five modes pass on both fields.
- [x] By-eye gate: Spread hues at NGC 2862 with luminance F129 on (spec `scratchpad/lum/AB.png` case): no magenta; Abell 3128 and Fornax A (F146 now hued; C8 lands in Task 12).
- [x] Verify. Commit.

### Task 6: A channel no group feeds is synthesised

**Files:** `utils/color/balanceWeights.ts`, `utils/display/display.constants.ts` (`BALANCE_MIN_SPAN`'s comment), `tests/color/balanceWeights.test.ts`, `tools/gpuCheck/page/checks/frame/{balanceCheck,balanceCheck.constants}.ts`.

**Behaviour:** after linearising, a component no group feeds gets, in each group, the mean of that group's fed components; then every component is normalised to sum 1 across groups. Signature unchanged. The doc's "a blue + red pair gives magenta-white" becomes the bicolour rule. `BALANCE_MIN_SPAN`'s comment loses "green in a blue + red mix" (it now guards only a channel whose anchors coincide).

- [x] Test `a blue + red pair synthesises green as their mean` ([0,0,1], [1,0,0] → [0, 0.5, 1], [1, 0.5, 0]).
- [x] Test `one fed channel draws grey` ([[1,0,0]] → [[1,1,1]]).
- [x] Test `three primaries are unchanged` (identity weights).
- [x] GPU: `balance-two-hues-green-identity` becomes `balance-two-hues-bicolour`: blue and red at their medians → the sky neutral (r = g = b, 1e-3), green no longer 0.
- [x] By-eye gate: a two-filter area under Spread hues (spec `F0F.png`: F106/F129): magenta → bicolour.
- [x] Verify. Commit.

### Task 7: A luminance filter the area lacks is substituted

**Files:** `utils/filters/widestFilter.ts` (create), `utils/processingRecipe/drawnRecipe.ts`, `@types/processingRecipe/editor/FieldSpec.ts`, `processingRecipes/steps/colour/luminanceStep.constants.ts`, `components/processingRecipe/StepFields/StepFields.tsx`, `components/processingRecipe/StepField/StepField.tsx` (the call), tests `tests/color/filters/widestFilter.test.ts` (create), `tests/processingRecipe/drawnRecipe.test.ts`.

**Contract:**
```ts
/** The mixed filter with the widest band (maxUm − minUm in IMAGING_FILTERS); null for an empty mix. No two imaging filters tie. */
export function widestFilter(names: string[]): FilterId | null;
// FieldSpec 'choice':
unlistedNote?: (value: string, mixed: FilterId[]) => string;
```
**Behaviour:**
- `drawnRecipe`'s luminance branch (`drawnRecipe.ts:22-25`): a named filter not in the area mix draws with `filter: widestFilter(areaMix)`, or off when that is null. Its comment cites DuJ5 in place of the old ruling.
- The tip: "`<filter>` isn't in this area's mix; `<stand-in>` stands in". `StepFields` binds `mixed` in its `mixedOnly` mapping (`StepFields.tsx:63`), so `StepField` calls `unlistedNote(chosen)` as today.

*As built:* the note's second argument is `offered`, the option values the control shows (for a `mixedOnly` choice, the mixed filters), and `StepField` passes it: binding in `StepFields` would leave `StepField` calling a two-argument note with one. `StepFields` is unchanged; `widestFilter` skips a value that names no imaging filter, so Task 8's `'mix'` option passes through.

- [x] Test `widestFilter picks F146 when mixed, else the next widest` (F106/F146/F213 → F146; F106/F158/F213 → F158).
- [x] Test `widestFilter of an empty mix is null`.
- [x] Test `a luminance filter the area lacks draws with the widest mixed filter` (replaces the "draws off" case).
- [x] Browser: the tip names the stand-in on Abell 3128 over an area without F146.
- [x] Verify. Commit.

### Task 8: "All mixed filters" luminance

**Files:** `packages/shared/src/@types/processingRecipe/steps/colour/LuminanceStep.ts`, `processingRecipes/steps/colour/luminanceStep.constants.ts`, `utils/display/luminanceWeights.ts` (create), `utils/display/mosaicDisplay.ts`, `utils/processingRecipe/drawnRecipe.ts`, `components/processingRecipe/StepFields/StepFields.tsx`, `@types/mosaic/display/MosaicDisplay.ts` (the `luminance` doc), tests `tests/display/luminanceWeights.test.ts` (create), `tests/processingRecipe/drawnRecipe.test.ts`.

**Contract:**
```ts
export type LuminanceStep = { kind: 'luminance'; filter: FilterId | 'mix'; amount: number };
/** Each layer's weight in the luminance target: (spread / σ₀)² / gain (spec C15: gain scales signal and noise alike),
 * normalised to mean 1 over the step's set ([filter], or every layer for 'mix'); 1 without σ₀; 0 outside the set
 * or with the step off (undefined). */
export function luminanceWeights(step: LuminanceStep | undefined, layers: LayerParams[]): Record<FilterId, number>;
```
**Behaviour:**
- `LUMINANCE_STEP.defaults.filter` → `'mix'`; the choice gains `{ value: 'mix', label: 'All mixed filters' }` first.
- `mixedOnly` keeps every option that names no filter (`StepFields.tsx:66`).
- `drawnRecipe` never substitutes `'mix'`.
- `mosaicDisplay` fills `LayerParams.luminance` from `luminanceWeights(enabledStep(drawn, 'luminance'), layers)`.

*As built:* the gpu-check harness's `groupOnce` also reads back the luminance target (`CompositeTexel.luminance`) for `luminance-mix-weights`. Task 6's single-channel rule made one colour group always balance to white, so `mosaicSaga.test`'s colour-pick case now picks over a pair (folded into Task 6's commit).

- [x] Test `a named filter weighs 1 and the others 0`.
- [x] Test `'mix' weighs each filter by its ungained inverse variance over its gain, mean 1`: A σ₀ 0.1, spread 1, gain 1; B σ₀ 0.4, spread 4, gain 2 → A 4/3, B 2/3. Equal σ at gains 0.5 and 1 → 4/3, 2/3.
- [x] Test `a filter without σ₀ weighs 1`.
- [x] Test `'mix' is never substituted` (drawnRecipe).
- [x] GPU: `luminance-mix-weights`: A n 0.2 at weight 4/3, B n 0.6 at weight 2/3 → the luminance target's r / g = 1/3 (1e-3).
- [x] Verify. Commit.

### Task 9: Colour fades to grey under the weakest group's SNR · review: yes

**Files:** `packages/shared/src/@types/processingRecipe/steps/colour/ChromaStep.ts` (create, `fade` only here), `StepParams.ts`, `processingRecipes/steps/colour/{chromaStep.constants.ts (create),colourStep.constants.ts}`, `processingRecipes/processingRecipes.constants.ts`, `utils/display/{mosaicDisplay,display.constants}.ts`, `@types/mosaic/display/MosaicDisplay.ts`, `services/mosaicOverlay/shaders/{accumulate,composite,resolve}.wgsl`, `overlayShaders.constants.ts`, `mosaicOverlay.constants.ts`, `utils/packDisplay.ts`, `gpu/{encodeFrame,viewTargets,pipelines,frameLoop}.ts`, `@types/SizedTargets.ts`, tests `tests/overlay/packDisplay.test.ts`, `tests/display/mosaicDisplay.test.ts`, `tools/gpuCheck/page/checks/frame/{chromaCheck.ts,chromaCheck.constants.ts}` (create), `tools/gpuCheck/@types/ChromaCase.ts` (create), `tools/gpuCheck/gpuCheck.constants.ts` (`PAGE_CHECKS`), `tools/seamCheck/{seamCheck.constants.ts,@types/SeamMode.ts,page/seamPage.ts}`.

**Contract:**
```ts
export type ChromaStep = { kind: 'chroma'; fade: number };      // Task 10 adds radius
// MosaicDisplay
chroma: Omit<ChromaStep, 'kind'>;                                // CHROMA_IDENTITY ({ fade: 0 }) while off
/** Weakest-SNR target: r16float, blend min, cleared to CHROMA_SNR_CAP. */
export const WEAKEST_SNR_TARGET: GPUColorTargetState;
```
`STEP_REGISTRY` gains `chroma` after `luminance`: optional, label "Colour noise", default `{ fade: 3 }`, field Fade (σ, 0–10, linear). `COLOUR_MAP_DRAWS` gains `chroma: { enabled: false }`; `COLOUR_MAP_HINT` names Colour noise.

**Layouts:** members target `a` = Σ colour SNR; display row `chromaFade @132`; weakest-SNR target = resolve g0 b5.

**Shaders:**
- Accumulate's members output `a`: `clamp(normalisedSample(v, sky, spread, 1) / fadeSigma, −cap, cap)`, or `cap` without σ.
- Composite gains `@location(2)`: the group's mean SNR (`a / g`) into the weakest-SNR target.
- Resolve, after balance and before gain: `c = mix(vec3(Y(c)), c, f)`, `f = select(1, smoothstep(0, chromaFade, weakest), chromaFade > 0)` (WGSL's `smoothstep` is undefined at equal edges).

*As built:* `CHROMA_SNR_CAP` is 100 σ (`mosaicOverlay.constants`). gpu-check's `resolveTexel` harness binds a weakest-SNR target too. By eye (fade 3, per-pixel SNR): the colour grain goes, but dark dust lanes (Orion's teal and red lanes, Carina's dark-red star field) grey out with it; Task 12 judges the preset default.

- [x] Test `packDisplay writes chromaFade at byte 132`.
- [x] GPU (`chromaCheck`): three primary groups, linear 0 to 1, add, fade step off: R and G at n 0.6 with fadeSigma 0.06 (SNR 10), B at n 0.3 with fadeSigma 0.2 (SNR 1.5), chroma fade 3 → `chroma-fade-weakest-group`: resolved display-linear (0.58917, 0.58917, 0.43917) (luma 0.57834 kept, half the chroma); `chroma-fade-off-identity` (fade 0 → (0.6, 0.6, 0.3)); `chroma-fade-no-sigma` (B without σ adds the cap → no fade). 1e-3.
- [x] `seam-check`: a new mode `chroma` (noise softening, chroma at its defaults) passes on both fields; `SeamMode` gains `chroma: Omit<ChromaStep, 'kind'> | null`.
- [x] By-eye gate: Orion and Carina with the step on: grey where the colour was noise, coloured nebulosity kept.
- [x] Verify. Commit.

### Task 10: Chroma is smoothed at a reduced resolution · review: yes

**Files:** `ChromaStep.ts` (+ radius), `chromaStep.constants.ts`, `utils/display/frame/{chromaFrame.ts (create),frame.constants.ts}`, `utils/display/display.constants.ts` (`CHROMA_IDENTITY`), `services/mosaicOverlay/shaders/blur/chroma.wgsl` (create), `shaders/{output.wgsl,overlayShaders.constants.ts}`, `gpu/{chromaPasses.ts (create),frameLoop,outputBindGroup,pipelines}.ts`, `mosaicOverlay.constants.ts`, tests `tests/display/frame/chromaFrame.test.ts` (create), `tools/gpuCheck/page/checks/frame/{chromaCheck,chromaCheck.constants}.ts`, harness `outputOnto.ts`.

**Contract:**
```ts
export type ChromaStep = { kind: 'chroma'; radius: number; fade: number }; // radius arcsec
export const CHROMA_IDENTITY: Omit<ChromaStep, 'kind'> = { radius: 0, fade: 0 };
/** σ_s = radius in device px; f = max(2, ⌈σ_s / CHROMA_SIGMA_MAX_PX⌉); target ⌈screen / f⌉; σ = σ_s / f (≤ 2, ≤ 13 taps).
 * uvScale maps a screen pixel to the target's uv; uvOffset 0; radius 0 → sigmaPx 0 (off). */
export function chromaFrame(view: OverlayView, radiusArcsec: number): BlurFrame;
export const CHROMA_SIGMA_MAX_PX = 2;
export const CHROMA_TARGET: GPUColorTargetState; // rgba16float, unblended, filterable
```
Registry default `{ radius: 0.15, fade: 3 }`; field Radius (″, 0.05–2, log).

**Passes:**
- `chromaPasses` builds the across and down passes through `blurPasses` with sources `[main display target, linear sampler]`, rebuilt when the target size changes; the frame loop runs them only while `sigmaPx > 0`.
- `chroma.wgsl`'s across tap samples the display target at the coarse texel's centre with the linear sampler and returns `(rgb · a, Y(rgb) · a)`.
- Output (binds the chroma row at g0 b5 and the chroma target at b6): while `chroma.sigmaPx > 0` and `B.a > LUMA_MIN`, `c = Y(c) · B.rgb / B.a`, before local contrast. The base view runs no chroma passes.

*As built:*
- `chromaFrame` returns a `ChromaFrame` (`BlurFrame` plus the target `size` and `factor`, the screen px per texel), because `chromaPasses` must size the target and the across tap must find a texel's centre on the screen.
- The across tap reads `factor` from a 16 B second row and filters the four nearest screen texels by hand (`textureLoad`), not with a sampler, so Task 11 can weight each texel by its own confidence.
- The factory is `gpu/createChromaPasses.ts`, like `createAnchorPass`. `@types/overlay/` was full, so `BlurFrame`, `ContrastFrame` and the new `ChromaFrame` moved to `@types/overlay/frame/`.
- The coarsening test uses σ_s 9.6 px, not 10: 10 sits on the ceil's edge, where float rounding picks 5 or 6.
- Frame cost (M1 Max, a 3800 × 2000 target, across + down): 0.99 ms at factor 2 and 1.19 ms at factor 3 for the colour-noise blur; 0.33 ms for a 20″ fill at fov 0.4 (factor 27).
- By eye at the default radius 0.15″ (σ 1.4 device px at Orion's grain view): star and dust colours stay crisp and luma is exact, but Orion's yellow speckles are about 0.4″ and survive it; Task 12 judges the radius.

- [x] Test `chromaFrame halves the screen while σ fits` (a view where 0.15″ is 3 device px → f 2, σ 1.5, size ⌈W/2⌉ × ⌈H/2⌉).
- [x] Test `chromaFrame coarsens past CHROMA_SIGMA_MAX_PX` (σ_s 10 px → f 5, σ 2).
- [x] Test `chromaFrame at radius 0 is off` (sigmaPx 0).
- [x] GPU: `chroma-luma-exact` (a 64 × 32 field of varied colours: every output pixel's luma equals its input's, 1e-3); `chroma-flat-identity` (a flat colour stays itself); `chroma-hole-rim` (a 12 × 12 coverage hole tints no rim pixel); `chroma-off-identity` (radius 0: the finish identity).
- [x] `seam-check` `chroma` mode passes on both fields.
- [x] By-eye gate: Orion and Carina: grain gone from colour, star colours and dust edges still crisp in luma; no colour halo spread past what the eye accepts (spec Risks, halo bleed).
- [x] Verify. Commit.

### Task 11: Coverage-aware colour · review: yes

**Why (spec C17):** at skycell edges only some filters' footprints reach, so the resolve's ÷ `sum.a` renormalises colour over the groups present and the hue jumps: tan, navy and peach slivers; Orion's top-right cells with no blue filter draw dark red (`scratchpad/task13/orion-4-settled.png`). Masking to the filters' intersection was priced and rejected: it turns every sliver into a hole and drops whole cells.

**Files:** `services/mosaicOverlay/shaders/{resolve.wgsl,output.wgsl,overlayShaders.constants.ts}`, `shaders/blur/chroma.wgsl`, `gpu/{chromaPasses,frameLoop,outputBindGroup}.ts`, `mosaicOverlay.constants.ts`, `utils/display/frame/frame.constants.ts`, `tools/gpuCheck/page/checks/frame/{chromaCheck,chromaCheck.constants}.ts`, `tools/gpuCheck/@types/ChromaCase.ts`.

**Contract:**
```ts
/** The fill blur's radius: a pixel missing some colour groups takes its hue from confident pixels this far around. */
export const COVERAGE_FILL_ARCSEC = 20;
/** Confidence ramps from 0 at COVERAGE_LOW to 1 at COVERAGE_FULL of the mix's colour weight (half-float slack below 1). */
export const COVERAGE_LOW = 0.5;
export const COVERAGE_FULL = 0.99;
```
**Behaviour:**
- **Coverage:** the resolve writes `sum.a` as the display target's alpha (was 1; 0 is still no data). Balanced weights make every channel sum to 1 over the groups, so `sum.a` is the share of the mix's colour weight with data.
- **Confidence:** `w = smoothstep(COVERAGE_LOW, COVERAGE_FULL, coverage)`. `chroma.wgsl`'s across tap returns `w · (rgb, Y(rgb))`.
- **Fill passes:** `chromaPasses` builds a second across/down pair at `chromaFrame(view, COVERAGE_FILL_ARCSEC)`, run every frame the display draws. They use the same shader and the same tap.
- **Output** (binds the fill row at g0 b7 and the fill target at b8):
  - own chroma = the colour-noise blur's `B.rgb / B.a` while that step's σ > 0, else `c / Y(c)`;
  - fill chroma = `F.rgb / F.a`, or neutral (1, 1, 1) where `F.a ≤ LUMA_MIN`;
  - `c = Y(c) · mix(fill, own, w)`.
- **Colour map:** it draws one colour group, so coverage is 1 wherever there is data: the identity, no branch.
- Local contrast's normalised convolution now weighs a pixel by its fractional coverage; no change to `contrast.wgsl`.

*As built:*
- `outputBindGroup` takes its three blurs as `{ contrast, chroma, fill }`, each a `BoundBlur` (`services/mosaicOverlay/@types/BoundBlur.ts`: row + target), not six positional arguments. The fill is a second `createChromaPasses`, no new factory.
- `coverage-full-identity` runs at coverage 0.995 (above COVERAGE_FULL, below 1), so it differs from `chroma-off-identity`; `coverage-hole-rim` runs at radius 0, the fill alone.
- Risk: at a large factor the across tap's bilinear reads 4 of f² screen texels, so the fill samples the screen sparsely; a sliver narrower than f device px can be missed by the fill and stay neutral. Not seen by eye at Orion.
- By eye: the Orion grain view's blue sliver band across the middle takes the nebula's hue and stops reading as a shard; the big scene's bottom-left and top-left speckled slivers lose their green and teal speckle. The top-right dark-red cast no longer shows at the big-scene view since Task 6's balance. A faint luma step stays at sliver edges; feathering luma waits for the owner.

- [x] GPU: `coverage-full-identity` (three groups everywhere: the output equals the chroma-off finish, 1e-3).
- [x] GPU: `coverage-sliver-takes-neighbour-hue` (a 64 × 32 screen of full-coverage linear (0.5, 0.3, 0.1) with a 6 × 32 band where only the red group has data: each band pixel's chroma equals the field's within 2e-2, and its luma is its own).
- [x] GPU: `coverage-isolated-neutral` (a screen where no pixel is at full coverage: the output is grey at each pixel's own luma).
- [x] GPU: `coverage-hole-rim` (a coverage hole tints no rim pixel).
- [x] `seam-check`: every mode passes on both fields.
- [x] By-eye gate: Orion at the spec's view (the screenshot above as "before"). The slivers take their neighbours' hue and stop reading as shards, the top-right cells lose their dark-red cast, and nothing nearby turns muddy. Note any luma band still visible; feathering luma is a follow-up only if the owner asks.
- [x] Verify. Commit.

### Task 12: Presets carry the new colour

**Files:** `processingRecipes/presets/{nasa-abell-3128,nasa-fornax-a,nasa-carina,nasa-galactic-centre,orion-approx,fixed-hues}.json`.

**Changes:**
- Abell 3128 and Fornax A: F146 keeps luminance and gets `color: [0, 1, 0]` (C8: it joins F106's green group in Abell 3128, F158's in Fornax A).
- Every hue preset lists `chroma` on at its defaults unless the by-eye pass says otherwise for that preset.
- Orion tries `luminance: { filter: 'mix', amount: 1 }`; it stays only if its before/after reads better.
- MAST-like and Spread hues change nothing.

*As built:*
- The registry default becomes `{ radius: 1.5, fade: 0 }`. At 0.15″ Orion's yellow speckles survived; 1.5″ takes their colour and keeps the stars' (4″ turns stars pink). Any fade above 0 greys real dust, because the SNR it reads is per pixel: fade 3 turns Orion's grain view nearly grey, and 0.3 still greys the big scene's left lane. Measuring SNR at the blur's scale is a follow-up. seam-check's `chroma` mode keeps fade 3 (`SEAM_CHROMA_FADE`) so the σ path stays covered.
- Before is the pre-Task-12 head (batch A plus Tasks 9–11), not `main`: the change is the presets. The press bench's baseline covers `main` for Orion and Fornax A.

- [x] No test: data.
- [x] By-eye gate over every preset in the spec's table, before (`main`) and after (this commit). The verdict per preset (kept, tuned, reverted) goes in the commit message.
- [x] Verify. Commit.

---

## Background

### Task 13: Background planes are measured · review: yes

**Files:** `@types/mosaic/BackgroundPlane.ts` (create), `utils/seams/backgroundPlanes.ts` (create), `utils/seams/seams.constants.ts`, `store/mosaic/{actions,mosaicSlice,mosaic.constants,mosaicSaga.constants}.ts`, `@types/store/MosaicState.ts`, `store/mosaic/measureSaga/measureBatchSaga.ts`, tests `tests/levels/seams/backgroundPlanes.test.ts` (create), `tests/sagas/measureSaga.test.ts`.

**Contract:**
```ts
/** One filter's large-scale sky, MJy/sr: v = c0 + a·ξ + b·η in the gnomonic plane about `centre` (a unit vector). */
export type BackgroundPlane = { centre: Vec3; coefficients: Vec3 };
export function backgroundPlanes(
    manifests: LevelManifest[],
    edges: Record<string, LevelImage>,
    offsets: Record<string, number>,
    pools: MeasuredPools,
): Record<FilterId, BackgroundPlane>;
export const planesMeasured: ActionCreatorWithPayload<Record<FilterId, BackgroundPlane>>;
```
**Rules:**
- Samples: each edges bin of each coadd (strip layout as `pairOffset` reads it), minus the coadd's offset, at its sky position through the manifest's `wcs` (`tanPixelToSky`), projected into the gnomonic plane about the mean direction of every sampled coadd's centre.
- Start set: bins under the filter's pooled p50 + `PLANE_START_SIGMAS` (3) × σ₀ (level-0 pooled σ).
- Fit: `PLANE_ROUNDS` (3) rounds of least squares v = c₀ + a·ξ + b·η, each dropping residuals above +`PLANE_CLIP_HIGH` (2.5) or below −`PLANE_CLIP_LOW` (4) MAD.
- Gauge: c₀ so the plane's residual median over the kept samples is 0.
- No plane under 3 non-collinear kept samples.
- `measureBatchSaga`: when manifests or edges changed, it puts `planesMeasured(backgroundPlanes(…))` from `poolStats` and `seamOffsets` of the run's records (recomputed, not copied from the store). `planes` sits in `MOSAIC_INITIAL_STATE` (so `selectionReset` empties it) and `planesMeasured` in `DISPLAY_WRITERS`.

*As built:*
- The edge bins go on the sky through `utils/seams/edgeSamples.ts` (an `EdgeSample`: direction and value less offset), and the clipped fit lives in `utils/seams/fitPlane.ts`; `backgroundPlanes` only gathers. ξ, η are arcmin (`ARCMIN_PER_RAD`), east and north as `makeTangentProjector` has them.
- The MAD is median |residual| about the plane, over the rows the last fit kept; every start row is re-judged each round. Bins on one line are caught by the (ξ, η) spread's determinant (`PLANE_COLLINEAR`).
- A filter without a histogram or σ gets no start cut, rather than no plane.
- `measureBatchSaga` recomputes both pools and offsets whenever either changed; it still puts each only when its own input changed.

- [x] Test `a tilted mosaic recovers its plane` (2 × 2 synthetic coadds, v = 1 + 0.02 ξ − 0.01 η in arcmin units plus noise-free sky; coefficients within 1e-6).
- [x] Test `a bright blob does not tilt the plane` (the same with one coadd's bins +50 σ₀ in a disc; coefficients within 1e-3 of the truth).
- [x] Test `seam offsets are taken out before the fit` (one coadd raised by 0.5 and its offset 0.5 given → the same plane).
- [x] Test `the plane's residual median over its kept samples is 0`.
- [x] Test `a filter with under three non-collinear samples gets no plane`.
- [x] Test (measureSaga) `edges arriving put planesMeasured after offsetsMeasured`.
- [x] Verify. Commit.

### Task 14: The gradient step subtracts the planes · review: yes

**Files:** `packages/shared/src/@types/processingRecipe/steps/input/GradientStep.ts` (create), `StepParams.ts`, `processingRecipes/steps/input/gradientStep.constants.ts` (create), `processingRecipes/processingRecipes.constants.ts`, `@types/mosaic/display/MosaicDisplay.ts`, `utils/display/mosaicDisplay.ts`, `store/@global/selectors/selectMosaicDisplay.ts`, `services/mosaicOverlay/utils/drawBackground.ts`, `processingRecipes/presets/nasa-fornax-a.json`, tests `tests/overlay/drawBackground.test.ts`, `tools/gpuCheck/page/checks/accumulate/backgroundCheck.ts` (create), `tools/gpuCheck/@types/BackgroundCase.ts` (create), `gpuCheck.constants.ts`, `tools/seamCheck/{seamCheck.constants.ts,@types/SeamMode.ts,page/seamPage.ts}`.

**Contract:**
```ts
export type GradientStep = { kind: 'gradient' };
// MosaicDisplay
planes: Record<FilterId, BackgroundPlane>;   // {} unless the gradient step is on
export function mosaicDisplay(stored, mix, stats, offsets, sigmas, planes: Record<FilterId, BackgroundPlane>): MosaicDisplay;
```
`STEP_REGISTRY` gains `gradient` after `background`: optional, label "Flatten gradient", no fields, help "Subtracts each filter's large-scale sky. Leave off where the gradient is real (dust, extinction).".

**`drawBackground`:** constant = the coadd's offset + the plane at the chunk's interior centre (uv ½, ½) less c0; slopes = the plane's gradient in (ξ, η) through the chunk's WCS Jacobian over its interior (`tanPixelToSky` at the centre and one pixel along u and v, scaled to the chunk's interior span at its level).

*As built:*
- The constant leaves out the plane's c0 (above). The plan's WCS test keeps its geometry but expects the offset alone at the plane's centre, and adds a level-1 chunk off centre for the constant.
- No `BackgroundCase` type: one GPU case, so `backgroundCheck` uses `BACKGROUND_CORE`, `BACKGROUND_PLANE` and `BACKGROUND_EXPECTED` from `gpuCheck.constants`.
- `seamPage.ts` sat at the 250-line limit; its header doc lost a line rather than splitting `seamMode` out, because `inPage` imports one page module.
- By eye: on the wide Fornax view (fov 1.1, 36 cells) the left-to-right red/green/yellow tilt goes, but a radial teal rim stays, which a plane can't hold. On the 3 × 3 core view the plane, fitted mostly in the halo, tints the right column and top yellow-green. Galactic Centre with the step on and off reads the same: its extinction is not a plane, so it stays off.
- Press bench (main baseline → this task): Fornax A cast gradient 21.8 → 4.0 (full), 6.5 → 2.3 (core), 17.0 → 2.4 (field); the core's background offset grows from 1.2 to 3.1 (yellow).

- [x] Test `a plane's background along a chunk follows its WCS` (a TAN chunk centred on the plane's centre, north up, CD = diag(−s, s): coefficients (c, a, b) → constant offset + c, d/du = −a · s · span, d/dv = b · s · span, 1e-9 relative).
- [x] Test `without the gradient step a draw's background is its offset alone` (planes ignored).
- [x] GPU: `background-plane` (a chunk of constant 1.0, sky 0, spread 1, background (0.2, 0.4, −0.2), at uv 0.375: n 0.825, 1e-4).
- [x] `seam-check`: a new mode `gradient` (noise softening, gradient on) passes on both fields; `SeamMode` gains `gradient: boolean`.
- [x] By-eye gate: Fornax A with `gradient` on: the global cast gone, the galaxy's halo and shells kept. Galactic Centre stays off; shoot it on and off once to confirm the extinction is real structure.
- [x] Verify. Commit.

---

## Look

### Task 15: The look trims · review: yes

**Files:** `packages/shared/src/@types/processingRecipe/steps/finish/LookStep.ts` (create), `StepParams.ts`, `processingRecipes/steps/finish/lookStep.constants.ts` (create), `processingRecipes/look.constants.ts` (create), `processingRecipes/processingRecipes.constants.ts`, `utils/display/{applyLook.ts (create),mosaicDisplay.ts}`, tests `tests/display/applyLook.test.ts` (create), `tests/sagas/streamLevelsSaga.test.ts`.

**Contract:**
```ts
export type LookStep = { kind: 'look'; brightness: number; contrast: number; colour: number; background: number; stars: number; nebula: number };
export type LookMacro = { label: string; apply: (value: number, display: MosaicDisplay) => MosaicDisplay };
export const LOOK_MACROS: Record<Exclude<keyof LookStep, 'kind'>, LookMacro>;
/** The stretch field the star-softness trim moves, per softening mode. */
export const STAR_KNEE_FIELD: Record<StretchStep['soften'], 'softness' | 'noiseSigmas'>;
/** Folds every macro over the display row; all-zero trims return the row unchanged. */
export function applyLook(display: MosaicDisplay, look: Omit<LookStep, 'kind'>): MosaicDisplay;
```
`STEP_REGISTRY` gains `look` **first**: required, defaults all 0, six number fields −1 to 1, step 0.05, linear. `mosaicDisplay` returns `applyLook(row, stepOf(drawn, 'look'))`. Presets carry no look step (the parser fills it neutral).

| key | label | moves | shape |
| --- | --- | --- | --- |
| brightness | Brightness | gain | × 2^(1.5 v) |
| contrast | Contrast | tone.contrast | × 2^(0.6 v) |
| colour | Colour | saturation.saturation | × 2^v |
| background | Background | stretch.black | + v · 0.01 · (white − black) |
| stars | Star softness | stretch[STAR_KNEE_FIELD[soften]] | × 2^(−v) |
| nebula | Nebula detail | localContrast.detail, compress | detail × 2^(0.6 v); compress + 0.3 v, clamped 0–1 |

The shapes are first guesses; Task 16's by-eye pass tunes them, and their range must allow a clearly different mood, not only a nudge.

*As built:*
- `LookMacro` lives in `@types/processingRecipe/LookMacro.ts` (one type per file); `LOOK_STEP`'s fields are built from `LOOK_MACROS`' labels.
- The parser already fills a required step a file omits with its defaults, on: no parser change. `parseProcessingRecipe.test`'s "every preset parses" now expects the neutral look as the one filled-in step.
- `applyLook` skips a trim at 0, so all-zero trims return the same row object (memos hold).
- Under noise softening, a layer with no measured σ yet draws its knee from `softness`, which Star softness does not move; that lasts only until the measure step puts σ, so `STAR_KNEE_FIELD` stays as contracted. With a linear curve there is no knee and the trim is inert.

- [x] Test `all-zero trims return the display row unchanged`.
- [x] Test `each macro moves only its own fields` (per key at 0.5: diff the row against the untrimmed one; only the table's fields differ).
- [x] Test `brightness 1 multiplies gain by 2^1.5`, `stars 1 under noise softening halves noiseSigmas and leaves softness`, `nebula 1 over an off local contrast step gives detail 2^0.6 and compress 0.3`.
- [x] Test (streamLevelsSaga) `a nebula trim over an off local contrast step fetches the base view's chunks` (the case Task 4 prepared for).
- [x] Verify. Commit.

### Task 16: The Look row

**Files:** `components/processingRecipe/LookRow/{LookRow.tsx,LookRow.module.css}` (create, or a `StepRow` variant: decide under the `create-component` skill), `components/processingRecipe/StepEditor/StepEditor.tsx`, `@roman-explorer/shared/components/common/Slider/` (only if the centre tick or double-click reset belongs to every slider).

**Brief (ui-ux.md template):**
- Person and job: as a visitor or the owner authoring a preset, I need six plain controls that move the image the way their names say, so I can make it my own without learning 30 fields.
- Place: the first row of the Render section, open by default, above the steps.
- States: neutral (all 0), trimmed, disabled while no mosaic draws (the steps' idle rule).
- Controls: six centred sliders with a tick at 0; labels lead; units only in a tooltip; double-click resets one; the row's `ResetButton` resets all six (Interaction 4). No explanatory text in the row.
- 400 wide: one column.

*As built:*
- A `StepRow` variant, no `LookRow`: the look runs the generic path (StepRow, StepFields, StepField). A number `FieldSpec` gains `neutral` (a `TrimSlider`: signed value, a tick at the neutral, double-click restores it) and `hint` (a tip with the unit and range, while enabled); `LOOK_STEP` sets both from `LOOK_MACROS` (`LookMacro.hint`). `StepEditor` opens `look` first (`OPENED_FIRST`); the row's reset is the step reset. `Slider` is unchanged.
- Disabled: `LOOK_STEP.idle` reads a new `DrawFacts.drawing` (`selectMosaicDrawing`: status loading or ready), so an empty mix or a capped area disables the trims with a tip on the title.
- Tuned shapes at ±1: Brightness ±2 stops of gain; Contrast ×0.5–×2; Colour ×0.5–×2 (kept); Background ±0.06 % of the span (0.012 at white 20), since ruled to v · 4σ₀ per filter (fix 4: a share of the span left F213's noise alone above black); Star softness knee ×2^∓1.5; Nebula detail ×0.5–×2 with compress ±0.5. The first guesses' Background (1 %) blacked out all but Orion's core and Carina's brightest dust at +1; Star softness and Nebula detail at ±1 were near invisible.
- Fornax A: Background +1 alone takes the sky to black (sky L* 34 → 7, the tone curve's floor) and keeps the halo and shells (L* between the shells 53 → 46; with Contrast +0.5 too, 41 and the shells crisper); the outer halo ends in a hard edge with an orange speckled rim. On the way (+0.3 to +0.8) the sky passes through red, magenta and green speckle: the noise's colour above black (Lupton). Brightness −1 (sky 22, halo 34) or Contrast +1 (sky 19, halo 44) alone keep a grey sky. On Carina, Background +1 also turns the faint dust blue-violet, the same Lupton hue.

- [x] No unit test (no DOM environment).
- [x] Screenshots at 1728 and 400 wide, every state, critiqued against the brief (ui-ux.md steps 6–8).
- [x] By-eye gate: on Carina and Orion, push each macro to both ends: each moves the image the way its name says, and the ends give genuinely different moods (darker and moodier, soft or crisp stars, quiet or rich dust). Tune `LOOK_MACROS` constants here.
- [x] Verify. Commit.

---

## Stars

### Task 17: Mask chunks reach the client · review: yes

**Files:** `packages/data/src/devServer/levels/{levelRoutes,levelsPlugin}.ts`, `packages/data/src/@types/devServer/LevelRoute.ts` (or wherever `LevelRoute` lives), `packages/data/src/utils/codec/decodeMaskChunk.ts` (create), `packages/data/src/@types/levels/F16Chunk.ts`, `packages/explorer/src/services/levelSource/levelSource.ts`, tests `packages/data/tests/codec/maskChunk.test.ts`, `packages/data/tests/devServer/{levelRoutes,levelsPlugin}.test.ts`, `packages/explorer/tests/services/levelSource.test.ts`.

**Contract:**
```ts
// LevelRoute gains
| { kind: 'mask'; coadd: CoaddRef; key: ChunkKey }      // …/<level>/<cx>_<cy>.mask
/** RXM1 bytes (encodeMaskChunk) → the chunk's mask, MASK_SATURATED | MASK_FILLED per pixel, gutter included. */
export function decodeMaskChunk(buffer: ArrayBuffer): { width: number; height: number; mask: Uint8Array };
export type F16Chunk = { key: ChunkKey; width: number; height: number; gutter: number; bits: Uint16Array; mask: Uint8Array };
```
**Behaviour:** the mask route serves `L<k>/<cx>_<cy>.mask.gz` as the chunk route serves values (gzipped, whatever `Accept-Encoding` says), and a level a partial set lacks starts the same cold build. `levelSource.chunk` fetches values and mask together and fails as one.

- [x] Test `decodeMaskChunk reads back what encodeMaskChunk wrote`.
- [x] Test `parseLevelRoute reads a mask path`.
- [x] Test (levelsPlugin) `a mask answers with the chunk's RXM1 bytes`.
- [x] Test (levelSource) `chunk returns the values and the mask of one chunk`.
- [x] Verify. Commit.

*As built:* `LevelStore` gains `readMask` and `levels.constants` `MASK_SEGMENT_SUFFIX` (the one place `.mask` is spelled, for the route and the client); `decodeMaskChunk` returns `Pick<F16Chunk, 'width' | 'height' | 'mask'>` (no inline types) and `decodeF16Chunk` now `Omit<F16Chunk, 'key' | 'mask'>`. The plugin test also covers a mask of a level a preview lacks (202, then 200); levelSource gains `chunk rejects when its mask fails, though its values arrived`, `a failed path stops its sibling polling 202s` (an inner AbortController joined to the caller's signal) and `chunk rejects a mask whose size differs from its values`. The gpu-check harness (`memberBindGroup`) uploads an all-zero mask. Every cached v7 set holds a `.mask.gz` beside each `.f16.gz` (30 033 of each, checked), so no fallback: a mask missing beside its chunk is a corrupt set and answers 500 like a missing chunk.

### Task 18: Saturated cores draw white · review: yes

**Files:** `services/mosaicOverlay/gpu/{textures,outputBindGroup,chromaPasses,frameLoop}.ts`, `services/mosaicOverlay/@types/OverlayTexture.ts`, `shaders/{accumulate,sampling,output,overlayShaders.constants}.wgsl/.ts`, `shaders/blur/chroma.wgsl`, `mosaicOverlay.constants.ts`, `tools/gpuCheck/page/checks/accumulate/saturationCheck.ts` (create), `tools/gpuCheck/@types/SaturationCase.ts` (create), harness `memberBindGroup.ts`.

**Behaviour:**
- `uploadLevel` uploads the mask as an r8uint texture beside the values; the draw binds it at accumulate g1 b2.
- Accumulate: `sat` = the bilinear weight of the taps that are +Infinity or carry `MASK_SATURATED`, written into the luminance output's `a` by every draw, whatever its weight (`sampleFinite` returns it as a third component).
- The confidence weight (Task 11) gains `× (1 − min(sat, 1))`; `chroma.wgsl` binds the luminance target to read it, in both the colour-noise and the fill passes.
- Output (binds the main view's luminance target): after the recombine, `c = mix(c, vec3(display.gain), min(sat, 1))`. The resolve does not change.
- `MASK_FILLED` without `MASK_SATURATED` stays an ordinary pixel.

**Layouts:** luminance target `a` = Σ sat; accumulate g1 b2 the r8uint mask; output g0 b9 the luminance target; `chroma.wgsl` reads it after its display and sampler sources.

- [x] GPU: `sat-infinity-white` (three groups, one +Infinity tap in one filter at weight 1 → output white × gain, 1e-3); `sat-mask-bit-white` (finite value, SAT bit → white); `sat-filled-ordinary` (FILLED alone → the ordinary colour); `sat-halo-keeps-colour` (chroma on: a coloured pixel beside a saturated core keeps its own chroma, 1e-3).
- [x] `seam-check` all modes pass on both fields.
- [x] By-eye gate: Carina and Galactic Centre at a zoom where bright stars resolve: white cores, coloured halos, no grey ring and no posterised step around a core.
- [x] Verify. Commit.

*As built:*
- **The white moved (controller's rulings after two by-eye passes):** from "`mix(c, vec3(display.gain), min(sat, 1))` after the recombine, before the finish" to display white after the finish, gated by how near white the pixel already is: `mix(f, vec3(1), min(sat, 1) · smoothstep(CORE_WHITE_LUMA_LOW 0.8, CORE_WHITE_LUMA_HIGH 0.95, Y(f)))`, `f = finish(c)`. After the finish, because a tone curve that tops out under 1 greys the core (the Galactic Centre's top knot is L 0.76: its cores drew as flat grey discs, sRGB 177). Gated, because without it those cores, on plateaus the preset already clips to orange (luma ~0.4), drew as white discs: a white disc on a clipped plateau reads as a sticker. Gain drops out.
- **sat is feathered, not bilinear:** `sampleFinite` reads the 3 × 3 taps about round(p) (the bilinear 2 × 2 among them still give the value) and sat is 1 − smoothstep(SAT_FULL_PX √½, SAT_FEATHER_PX, the distance in data px to the nearest tap that is +Infinity or carries MASK_SATURATED). Inside a core's footprint it is 1; its edge fades over about 0.8 data px. SAT_FEATHER_PX = GUTTER_PX + 0.5 = 1.5: a tap past the gutter is always ≥ 1.5 px from a sample, so both chunks at a seam see the same taps and the feather never steps there (review: a 2 px feather gave 0.33 on one side, 0 on the other; `sat-chunk-seam` pins it). No new pass; the draw reads 9 texels and 9 mask texels per fragment instead of 4, which Task 19 measures.
- `MASK_SATURATED` reaches the WGSL from `@roman-explorer/data/utils/source/source.constants` (a new `exports` entry; a running Vite needs a restart to resolve it).
- `chroma.wgsl` binds the luminance target at g0 b3, after the display source and Task 10's 16 B coarse row (there is no sampler source). `createChromaPasses` and `outputBindGroup` take the screen as `Pick<SizedTargets, 'display' | 'luminance'>` (the overlay's `@types/` is full).
- gpu-check: "weight 1" is every red tap +Infinity (a 2 × 2 chunk samples √½ px from each tap, within SAT_FULL_PX). The white cases sit near white (0.96) so the gate is open; three more pin the rest: `sat-far-from-white-keeps-colour` (luma 0.43: no white), `sat-gate-half-way` (luma 0.875: half way) and `sat-feather` (one saturated tap 1.06 px away: sat 0.58083 by hand); `sat-chunk-seam` runs `sampleFinite` in a compute pass on two neighbouring chunks at their shared sky point. `sat-halo-keeps-colour` checks the pixels outside its red core only, since the gate now leaves a core far from white its own pixel. `AccumulateMember` gains an optional `mask`, `chromaOutput` a saturation picture.
- By eye (fov 0.04, `scratchpad/batchC/task18/cores-*-v3.png`): the Galactic Centre looks as it did before Task 18 (no discs; p99 change 8/255, the largest 37 where a clipped core now takes its halo's slightly deeper orange). Carina's spiked cores stay clean and near white with soft edges, with no blob and no stray white pixel; they move at most 8/255, since they were already near white. The two passes before the gate (grey discs, then white discs) are `cores-*-before`/`after`/`v2` there. With the 1.5 px feather (`cores-carina-v4.png`), Carina is within 6/255 of v3.

### Task 19: Frame cost and the ADR note

**Files:** `tools/gpuCheck/page/checks/cost/frameCostCheck.ts` (create), `tools/gpuCheck/gpuCheck.constants.ts`, `tools/gpuCheck/README.md`, `packages/docs/adrs/0002-recipe-as-data.md`.

- [x] `frame-cost`: with `timestamp-query`, time a whole frame (`encodeFrame`, chroma passes, output) at 3456 × 2000 over 60 frames, chroma on and off, and report the median ms of each and their difference. Report-only; the spec's estimate is +0.5–1 ms. A device without `timestamp-query` prints SKIP, not FAIL.
- [x] Append the spec's "ADR 0002 note" to ADR 0002 verbatim, with the measured cost.
- [x] Verify. Commit.

*As built:* `frame-cost` runs a whole frame through new harness files `harness/cost/frameRig` (the frame loop's pass sequence at a given size, one 512² chunk per colour group over the screen) and `timeFrame` (a Proxy over the encoder gives each render pass its own timestamp slots; the frame is first begin to last end), so `encodeFrame` needed no hook. It requests its own device with `timestamp-query` (Chromium exposed it on the Apple Metal adapter with the existing launch flags, no extra flag); without the feature it returns `skipped`, which gpu-check prints as SKIP (`GpuCheckResult.skipped`). `checkQuad` takes an optional view; `vite-env.d.ts` declares `GPUBufferUsage.QUERY_RESOLVE`. Measured (3 runs, 60 frames after 5 warm-up, 3456 × 2000, three groups, colour noise 1.5″ and fade 3): chroma on 7.41, 7.73, 7.60 ms; off 5.51, 5.44, 5.44 ms; difference 1.9, 2.3, 2.2 ms, above the spec's +0.5–1 ms. The off frame still runs the coverage fill, the accumulate's 9 value and 9 mask loads per fragment (Task 18) and the output pass, so they are in both medians and the check does not isolate them; a Task 18 cost would need a second variant with the 3 × 3 taps removed. ADR 0002 carries the note and the measured cost.

---

## Bench

### Task 20: The press bench renders each field framed on NASA's image

**Files:** `tools/pressBench/{pressBench.ts,pressBench.constants.ts,README.md}` (create), `tools/pressBench/@types/{PressField,PressView}.ts` (create), `tools/pressBench/page/benchPage.ts` (create), `tools/pressBench/avm/readAvm.ts` (create), `package.json` (script `press-bench`), `.gitignore` (`tools/pressBench/.refs/`, `tools/pressBench/out/`).

**Contract:**
```ts
/** One press field: NASA's image, the preset drawn and the skycells selected; `view` is used only when the image has no AVM. */
export type PressField = { id: string; url: string; sha256: string; preset: string; skycells: string[]; view: PressView | null };
/** Where the render looks: centre (deg), fov across (deg), rotation (deg east of north). */
export type PressView = { ra: number; dec: number; fovDeg: number; rotationDeg: number };
/** AVM Spatial.* from the image's XMP packet; null without one. */
export function readAvm(bytes: Uint8Array): { view: PressView; size: Vec2 } | null;
export const BENCH_WIDTH_PX = 1600;
```
**Behaviour:**
- `npm run press-bench -- --url <dev server> [--field <id>] [--baseline write]`.
- Per field: download to `.refs/` and check the sha256 (refuse a mismatch); read the AVM (else `view`); open the app as `seamCheck` does (`launchGpuChromium`, Vite import of `page/benchPage.ts`), choose the preset, select the skycells, wait until every coadd draws its target level; size the canvas to the reference's aspect at `BENCH_WIDTH_PX`; write `ours.png`, `ref.png` (the reference resampled to the same size) and `view.json` into `out/<run>/<field>/`.
- The first five fields: Carina, Galactic Centre, Abell 3128, Fornax A, Orion.
- The driver is the only AVM reader.

- [x] Test (vitest, `tests/tools/`) `readAvm reads Spatial.ReferenceValue, Scale and Rotation from an XMP packet` (a hand-written packet: RA 160.9, Dec −59.9, scale −2.7e-5 deg/px, rotation 12 → that view; 0 without AVM → null).
- [x] ~~Run it over Carina; `ours.png` and `ref.png` show the same footprint by eye.~~ Deferred: Carina's frame is defined but not yet run.
- [x] Verify. Commit. (Tasks 20–21 shipped in #19, 13656e3.)

### Task 21: The press bench measures defects per region

**Files:** `tools/pressBench/metrics/{score.py,register.py,regions.py,measures.py,report.py,metrics.constants.py}` (create), `tools/pressBench/requirements.txt` (create), `tools/pressBench/baseline.json` (create), `tools/pressBench/pressBench.ts` (spawns `python3 -I tools/pressBench/metrics/score.py <field dir>`), `tools/pressBench/README.md`.

**Registration:** from the identity (the render is framed on the reference), refined by star ICP (the scratch `orion/icp.py` method: DoG peaks in both, nearest-neighbour pairs, trimmed least squares) to an order-2 polynomial (our sky is AIT, theirs TAN). The residual (px, median over matched stars) is reported; over 1.5 px fails the field and skips its measures.

**Region masks** (from the registered reference, saved as PNGs):

| region | rule |
| --- | --- |
| stars | DoG peaks; a disc of the measured core radius |
| star rings | annulus of 1–3 core radii |
| dust | luma under its 64 px median by more than k MAD, inside the nebula envelope |
| bright nebula | smoothed luma above p70, minus stars |
| background | smoothed luma under p20, minus stars and dust |

**Measures** (OKLab on 8-bit sRGB as seen; per region median, p10, p90; "watch" names the defect):

| measure | regions | definition | watch |
| --- | --- | --- | --- |
| luma noise ratio | background, nebula | MAD(L − G₂(L)), ours / NASA | grain |
| chroma noise ratio | background, nebula | MAD \|ab − G₂(ab)\|, ours / NASA | colour grain |
| detail colour | star rings, dust | ΔE_ab and hue-angle difference per star / lane pixel; ring chroma ours / NASA | colour lost or posterised around stars and in lanes |
| colour offset | every region | median ab offset vector, ours − NASA | an unintended cast |
| cast and gradient | background | plane fit of a, b, L over the field, each image alone: offset and slope per degree | a slope in ours where NASA's is flat |
| detail per scale | nebula, dust, stars | band-pass energy of L, ours / NASA: local (DoG 1–2, 4–8 px), global (16–32 px) | smeared or overcooked detail |
| tone | every region | L at p5, p50, p95, ours − NASA | crushed blacks, clipped highlights |

**Output:** `out/<run>/<field>.json`, side-by-side and difference PNGs, a markdown table with each measure's delta against `baseline.json`; `--baseline write` replaces it after the owner's review. No pass/fail on a measure: the table flags, the eye decides (owner).

- [x] Test (pytest-free, a `score.py --self-test` run): a synthetic pair where ours is NASA's plus a known ab plane and Gaussian chroma noise → cast slope and chroma noise ratio recover them (10 %); an identical pair registers at residual < 0.1 px.
- [x] Run over ~~the five fields~~ Fornax A and Orion (Carina, Galactic Centre and Abell 3128 deferred: frames defined, not yet run) on `main` and on the branch; write the baseline from `main`; put the branch's table and the by-eye before/after pairs beside the PR.
- [x] Verify (`npm run typecheck`, `npx prettier --check .`; Python files under 250 lines, constants in `metrics.constants.py`). Commit.

---

## Review Focus

1. **Luminance draws where colour did not, or twice.** `luminance-weight-no-data` (Task 5), `mosaicDisplay weighs the luminance step's filter 1 and every other layer 0` (Task 5), `luminance-mix-weights` (Task 8).
2. **A layout drifts between `packDisplay` and the WGSL.** `packDisplay writes a draw's background at bytes 16–27…` (Task 3), `… luminance weight at byte 12 and an anchor's … weight at 32` (Task 5), `… chromaFade at byte 132` (Task 9).
3. **Something steps at a skycell border.** The seam check's `chroma` (Tasks 9–10) and `gradient` (Task 14) modes; `a bright blob does not tilt the plane` (Task 13).
4. **Chroma smoothing changes brightness or tints holes.** `chroma-luma-exact`, `chroma-hole-rim` (Task 10).
5. **A trim on an off step draws but nothing fetches.** `a nebula trim over an off local contrast step fetches the base view's chunks` (Task 15).
6. **A pixel missing a filter jumps hue, or the fill tints full-coverage colour.** `coverage-sliver-takes-neighbour-hue`, `coverage-full-identity` (Task 11).
7. **A saturated core greys or tints its halo.** `sat-halo-keeps-colour`, `sat-filled-ordinary` (Task 18).
8. **The image got worse while a number got better.** The by-eye gate in Tasks 5, 6, 9, 10, 11, 12, 14, 16, 18 and 21.

## Definition of Done

- **Deliverables:**
  - Types and registry: `LuminanceStep.filter` with `'mix'`; `ChromaStep`, `GradientStep`, `LookStep` and their registry rows (look first, gradient after background, chroma after luminance); `LOOK_MACROS`, `STAR_KNEE_FIELD`, `CHROMA_IDENTITY`.
  - Pure utils: `widestFilter`, `luminanceWeights`, `chromaFrame`, `backgroundPlanes`, `drawBackground`, `applyLook`; `balanceWeights`' synthesised channel.
  - GPU: luminance as a weight (no luminance pass, group variant or sentinel); the weakest-SNR target and the resolve's chroma fade; `blur.wgsl`, `chroma.wgsl`, `chromaPasses` with the colour-noise and fill pairs; coverage as the display alpha and the confidence weight; per-draw background planes; the mask texture and the output's white cores.
  - Store: `planes` and `planesMeasured`; `selectLocalContrast` and `luminanceFilter` gone; the filter chart's luminance no-hue band gone.
  - Data: the mask route and `decodeMaskChunk`.
  - Tools: gpu-check cases (luminance weight, bicolour, chroma fade and smoothing, coverage, background plane, saturation, frame cost); seam-check modes `chroma` and `gradient`; `tools/pressBench` with `baseline.json`.
  - ADR 0002's colour note with the measured frame cost.
- **Observable behaviours:**
  - Spread hues with luminance on: no magenta, no grey; a two-filter area draws a bicolour.
  - A luminance filter the area lacks: the widest mixed filter stands in, and the tip names it.
  - Orion's sky: colour grain gone, luma detail kept; faint colour fades to grey where the colour SNR is low.
  - Footprint slivers at skycell edges take their neighbours' hue; cells missing a filter lose their single-hue cast; no data is masked.
  - Fornax A with Flatten gradient: the cast gone, no step at any skycell border.
  - The Look row: six sliders, each moving the image as named; double-click resets one, the row's reset all six; the ends give clearly different moods.
  - Bright stars: white cores, halos in their own colour.
  - Every preset's before/after judged by eye and kept, tuned or reverted, verdicts recorded.
  - The bench's table beside the PR for the five fields.
- **Deferred:**
  - A seam-continuous per-pixel σ for the chroma fade (err/weight bake in Prepare).
  - A quadratic background surface (waits for the bench to show a residual).
  - Deconvolution, star removal, ML denoisers; cross-filter dropout repair.
  - Bench fields beyond the five; hand-drawn masks; a 2-landmark fallback.
