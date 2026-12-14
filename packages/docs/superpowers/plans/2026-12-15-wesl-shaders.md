# WESL shaders Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: `superpowers:subagent-driven-development`, under [`sdd-execution.md`](../conventions/sdd-execution.md) (decided; no other method). Steps use checkbox syntax. Written per [`plan-style.md`](../conventions/plan-style.md): contract code yes, implementation code no.

**Goal:** the mosaic overlay's shaders follow skymap's WESL rules. They are `.wesl` modules linked at build time by `weslStaticPlugin` (`?static`), split into one folder per shader family (`io.wesl`, `vertex.wesl`, fragments) over a `lib/` of cohesive modules. TS stays authoritative for every shared value: a hand mirror in `lib/constants.wesl`, pinned by a parity test. Every shader module goes through `createShaderModuleWithDevLog`, and every GPU resource gets a `label`. Two convention tests guard the shape and the names. **No behaviour change:** gpu-check and seam-check print the same numbers before and after every task.

**Architecture:** today 14 `.wgsl` files (663 lines) are loaded `?raw` and concatenated per pipeline by `shaders/overlayShaders.constants.ts`, which also injects 17 TS values as WGSL text. After this plan, each pipeline stage is one root `.wesl` file. The linker pulls in what it `import`s from `lib/` and emits a flat WGSL string, so the concatenation file and its injection go away. Its byte-layout header moves into the `.wesl` file that declares each struct.

**Tech stack:** adds `wesl@0.7.26`, `smol-toml@1.9.0` and `tinyglobby@0.2.17` as exact-pinned root devDependencies, as skymap pins them. No runtime dependency: the linker runs only in Vite and Vitest.

**Spec:** none. This is a pure refactor, and its layout is checkpointed with the owner here (§Proposed layout) instead. It is also the ground preparation for the queued output-histogram feature, which adds a storage binding and a clip tint to the output pass: `output/` is their home. The float-tiles spec (`specs/completed/2026-12-12-float-tiles-design.md`) once planned WESL `?static` and then shipped `?raw`. This owner request overrides that call. Sources: skymap's `.claude/skills/wesl-shaders/SKILL.md`, `tools/utils/vite/weslStaticPlugin.ts` (+ its test), `tests/conventions/{shaderFolderShape,weslNames}.test.ts`, `tests/services/gpu/shaders/constants.parity.test.ts` and `packages/shared/src/services/gpu/shaderCompileLogger.ts`. Read them, but change nothing in skymap.

## Global constraints

- **Pixel-identical is the bar.** Each task ends with these gates, in order: `npm run typecheck`, `npm test`, `npm run build`, `npm run gpu-check -- --url <dev>` (every check) and `npm run seam-check -- --url <dev>` (both fields, all seven modes). Diff gpu-check and seam-check output against the Task 0 baseline. Every PASS/FAIL line and every measured number must match. Only these may differ: the adapter line, and `frame-cost`'s milliseconds, which must still pass. Any drift fails the task: revert, then bisect.
- **Dev server:** one per worktree via `/dev`. It stays running (CLAUDE.md). A `vite.config.ts` or dependency change restarts it. gpu-check and seam-check have **no Vite config of their own**: they import page modules through the running explorer dev server (`/@fs/`), so the explorer's plugin links their shaders.
- **Linker gotchas** (skymap skill; re-test on any `wesl` bump):
  - The import root is the literal `package::`.
  - Every `import` goes above the first declaration.
  - The last path segment names a symbol in a module (`package::lib::pixel::stretch`), never a file.
  - An entry point keeps its name only when declared in the root file, so lib modules hold plain functions.
  - Lib modules take what they read as parameters, with no `@group/@binding` of their own.
- **Brief rule:** every implementer touching `.wesl` invokes the `wesl-shaders` skill first (it lands in Task 3).
- **Conventions:** `type` aliases, no barrels, one symbol per file in `utils/` and `@types/`, constants in `<thing>.constants.ts`, files ≤ 250 lines, folders ≤ 12 entries. Comments per [`comments.md`](../conventions/comments.md). A `.wesl` file that carries a byte-layout table says so on its header's first line, and may run over budget.
- **Commits:** one per task. No `Co-Authored-By` trailer and no "Generated with" footer, ever. Never `--no-verify`.

## Proposed layout

Shader root `packages/explorer/src/services/mosaicOverlay/shaders/` (`wesl.toml` `root`):

```
shaders/
  lib/                      shared modules: plain fns, structs, consts; no bindings, no entry points
    constants.wesl          every TS-owned value, hand-mirrored under its TS name (parity-tested)
    fullscreen.wesl         fullscreenClip(vertexIndex): the covering triangle's clip position
    projection.wesl         View (64 B table), aitoff, aitoffRef, skyToClip(view, anchor, offset)
    sampling.wesl           isFiniteValue, isSaturated, sampleFinite
    display.wesl            Display (144 B table) + FADE_ON (the one code with no TS twin)
    pixel.wesl              stretch … localContrast, GroupSum: the per-pixel maths on values
    blur.wesl               BlurFrame (32 B table), blurReach, gaussianWeight, outsideTexture, texelOrZero
  accumulate/               mesh pass, chunk × layer → group + luminance targets
    io.wesl                 VOut, Layer (48 B table), AccumulateOut + target table, vertex-buffer table
    vertex.wesl             vs: bindings view g0b0, layer g1b0
    fragment.wesl           fs
  mix/                      the colour mix, group targets → display target (fullscreen)
    io.wesl                 FullscreenOut, Group (16 B), Anchor (48 B stride), CompositeOut + target tables
    vertex.wesl             vs → fullscreenClip
    compositeFragment.wesl  fs
    anchorFragment.wesl     fs
    resolveFragment.wesl    fs (balanceColour stays here)
  blur/                     Gaussian blurs and chroma's box passes (fullscreen)
    io.wesl                 FullscreenOut + blur/chroma target tables
    vertex.wesl             vs → fullscreenClip
    texelFragment.wesl      fsAcross, fsDown: pass-through tap (was BLUR_DOWN_WGSL)
    contrastFragment.wesl   fsAcross: local contrast's log-luma tap (was LOCAL_CONTRAST_WGSL)
    chromaBoxFragment.wesl  fsAcross, fsDown: chroma's f × f box (was CHROMA_WGSL)
  output/                   the frame's last pass onto the canvas; the output-histogram's home
    io.wesl                 FullscreenOut (+ the histogram's bin struct, later)
    vertex.wesl             vs → fullscreenClip
    fragment.wesl           fs + its binding table (srgbEncode stays here; the histogram binding and clip tint land here)
    finish.wesl             OKLab tone + saturation (folder-local module, no entry point)
  probes/                   compute-only, run by gpu-check alone, never imported by the app (so never bundled)
    projectionProbe.wesl    probe: skyToClip per corner
    satSeamProbe.wesl       probe: sampleFinite on both sides of a chunk seam
```

**One fullscreen vertex stage, family-local entry.** The corner maths has one definition: `lib/fullscreen.wesl::fullscreenClip(vertexIndex: u32) -> vec4f`. It is a plain function, because an imported `@vertex` entry is not guaranteed to keep its name (skymap's `lib/fullscreenTri.wesl` shape). Each fullscreen family's `vertex.wesl` declares `@vertex fn vs(@builtin(vertex_index) vertexIndex: u32) -> FullscreenOut`, which wraps it. Its `io.wesl` declares `FullscreenOut { @builtin(position) pos: vec4f }`, the only varying, which every fragment reads as `in.pos`. The struct is repeated once per family because WESL has no re-export, and `io.wesl` is the family's varyings by rule. Three families share the vertex stage instead of seven passes, because folders follow "changes together":
- composite, anchor and resolve are one colour path (anchor exists to land where composite → resolve would);
- the chroma boxes feed the generic blur (they already share `blur/` today);
- output stands alone.

**Old → new:**

| today | after |
| --- | --- |
| `fullscreen.wgsl` | `lib/fullscreen.wesl` (`fullscreenClip`), wrapped by `{mix,blur,output}/vertex.wesl` |
| `projection.wgsl` | `lib/projection.wesl`; the `view` binding moves to `accumulate/vertex.wesl` and `skyToClip` takes `view` as a parameter |
| `sampling.wgsl` | `lib/sampling.wesl` |
| `pixel.wgsl` | `lib/display.wesl` (Display), `lib/pixel.wesl` (maths), `lib/blur.wesl` (BlurFrame); the TS-coded codes → `lib/constants.wesl` |
| `accumulate.wgsl` | `accumulate/{io,vertex,fragment}.wesl` |
| `composite.wgsl` | `mix/compositeFragment.wesl`; `Group`, `CompositeOut` → `mix/io.wesl` |
| `anchor.wgsl` | `mix/anchorFragment.wesl`; `Anchor` → `mix/io.wesl` |
| `resolve.wgsl` | `mix/resolveFragment.wesl` |
| `finish.wgsl` | `output/finish.wesl` |
| `output.wgsl` | `output/fragment.wesl` |
| `blur/blur.wgsl` | `lib/blur.wesl` (`blurReach`, `gaussianWeight`); its loop sits in each tap's fragment |
| `blur/texelTap.wgsl` | `lib/blur.wesl::texelOrZero` + `blur/texelFragment.wesl` |
| `blur/contrast.wgsl` | `blur/contrastFragment.wesl` |
| `blur/chroma.wgsl` | `blur/chromaBoxFragment.wesl` |
| `overlayShaders.constants.ts` | deleted: values → `lib/constants.wesl`, its layout header → the `.wesl` declaring each struct |
| `tools/gpuCheck/.../{projection,satSeam}Probe.wgsl` | `shaders/probes/*.wesl` |

**Pipelines keep their shape, and only `pipelines.ts` names shader files.** `gpu/pipelines.ts` builds the same pipelines, now each from a vertex module and a fragment module. Entry names become `vs` / `fs` / `fsAcross` / `fsDown`.

Today `frameLoop.ts` and gpu-check's `checkPipelines.ts` import `LOCAL_CONTRAST_WGSL` and hand it to `blurPipelines(device, acrossWgsl, format)`. That makes the caller know which shader a pipeline runs, and after linking it would mean a `?static` import outside `pipelines.ts`. Task 6 un-braids it:
- a new export `localContrastPipelines(device): GPURenderPipeline[]` (contrast across, texel down, into `LOCAL_CONTRAST_TARGET.format`) replaces both callers' `blurPipelines(…)`;
- `blurPipelines` stays module-private, called by it and by `chromaPipelines`.

(entanglement-radar, design time.)

## File map

```
package.json, package-lock.json                                         (modify: 3 devDependencies)
vitest.config.ts                                                        (modify: register the plugin)
tools/vite/{weslStaticPlugin.ts, weslStaticPlugin.constants.ts, @types/WeslProject.ts}   (new)
tools/tsconfig.json                                                     (modify: include vite)
tests/tools/weslStaticPlugin.test.ts                                    (new)
packages/explorer/{wesl.toml (new), vite.config.ts, src/vite-env.d.ts}  (modify)
packages/shared/src/services/gpu/shaderCompileLogger.ts                 (new; copy of skymap's)
packages/shared/package.json                                            (modify: "./services/*" export)
packages/explorer/src/services/mosaicOverlay/shaders/**                 (rewritten per the layout)
packages/explorer/src/services/mosaicOverlay/{gpu/*.ts, utils/pack{View,Display,BlurFrame}.ts, mosaicOverlay.constants.ts}  (modify)
packages/explorer/src/services/gpu/initGpu.ts                           (modify: labels, if it creates resources)
packages/explorer/tests/services/mosaicOverlay/shaderConstants.parity.test.ts   (new)
tools/gpuCheck/{page/**, README.md, gpuCheck.constants.ts}, tools/seamCheck/{README.md, page/geometry/screenOf.ts}  (modify)
tests/conventions/{shaderFolderShape,weslNames}.test.ts                 (new)
.claude/skills/wesl-shaders/SKILL.md                                    (new)
CLAUDE.md                                                               (modify: one line; in this worktree only)
```

## Task 0: Baseline (no commit)

- [ ] On the branch's base (`9e6fbc5`), with `/dev` up, save `npm run gpu-check` and `npm run seam-check` output to `.superpowers/sdd/2026-12-15-wesl-shaders/baseline-{gpu,seam}.txt` (warm cache: run seam-check once first if coadds build).
- [ ] Record both commands and the dev URL in the ledger. Every later task diffs against these files.

## Tooling

### Task 1: weslStaticPlugin, wired · review: yes

**Files:** `tools/vite/weslStaticPlugin.ts`, `tools/vite/weslStaticPlugin.constants.ts` (`STATIC_ID`), `tools/vite/@types/WeslProject.ts` (create), `tests/tools/weslStaticPlugin.test.ts` (create), `packages/explorer/wesl.toml` (create), `packages/explorer/vite.config.ts`, `vitest.config.ts`, `packages/explorer/src/vite-env.d.ts`, `tools/tsconfig.json`, `package.json`, `package-lock.json` (modify).

**Contract:**
```ts
/** `weslToml` is the absolute (or cwd-relative) path of the wesl.toml whose `include`/`root` it links against. */
export function weslStaticPlugin(options: { weslToml?: string }): Plugin; // name 'roman-explorer:wesl-static', enforce 'pre'
```
```ts
// vite-env.d.ts
declare module '*.wesl?static' { const wgsl: string; export default wgsl; }
```
```toml
# packages/explorer/wesl.toml
edition = "unstable_2025"
include = ["src/services/mosaicOverlay/shaders/**/*.wesl"]
root = "src/services/mosaicOverlay/shaders"
```

**Behaviour:** a port of skymap's plugin. It reads the toml and every source once, links `<file>.wesl?static` to `export default <JSON string>`, drops its cache on a `.wesl` or toml change and invalidates every `?static` module on HMR. Two departures from the copy:
- skymap's `configureVitest` cache-key hook is dropped, because this repo's Vitest has no `fsModuleCache`.
- `WeslProject` lives in `tools/vite/@types/`.

Registration:
- `packages/explorer/vite.config.ts`: `weslStaticPlugin({ weslToml: fileURLToPath(new URL('./wesl.toml', import.meta.url)) })` ahead of `react()`.
- Root `vitest.config.ts`: `plugins: [weslStaticPlugin({ weslToml: 'packages/explorer/wesl.toml' })]`. This is gotcha #4: Vitest does not inherit Vite's plugins. The explorer workspace's own `vitest` reads `vite.config.ts`, so it is covered.

Port the toml's header comment (why `?static`, not `?link`) trimmed to the budget.

- [ ] Port skymap's three plugin tests unchanged in substance: `links a ?static import with its package:: imports under the toml root`, `leaves every other id to the rest of the pipeline`, `relinks with a changed dependency once it is told the file changed`.
- [ ] `npm install` with the three exact pins. The lockfile changes.
- [ ] Gates (no shader imports `?static` yet, so gpu/seam must match trivially). Commit.

### Task 2: Compile logger and labels everywhere

**Files:** `packages/shared/src/services/gpu/shaderCompileLogger.ts` (create, copied from skymap verbatim but for its `?static` wording), `packages/shared/package.json` (`"./services/*": "./src/services/*.ts"`), every file in `packages/explorer/src` and `tools/` that calls `device.create*`. Today that is `mosaicOverlay/gpu/{pipelines,blurPasses,createAnchorPass,createChromaPasses,encodeFrame,frameLoop,fullscreenPass,outputBindGroup,sceneMeshes,textures,viewTargets}.ts` and `tools/gpuCheck/page/{checks,harness}/**`. Find them with `grep -rnE "create(ShaderModule|BindGroupLayout|BindGroup|Buffer|Texture|Sampler|PipelineLayout|RenderPipeline|ComputePipeline)\("`.

**Contract:**
```ts
export function createShaderModuleWithDevLog(device: GPUDevice, code: string, label: string): GPUShaderModule;
```

**Behaviour:**
- Every `createShaderModule` in app and tools becomes `createShaderModuleWithDevLog`. In dev, a compile error logs its message, the offending linked line and the whole linked WGSL.
- Every shader module, render/compute pipeline, pipeline layout, bind group layout, bind group, buffer, texture and sampler gets `label`.
- Label scheme, kebab-case: `<pass>-<role>` (`accumulate-pipeline`, `accumulate-frame-bgl`, `layer-records`, `group-target`). Prefix tools' labels with `gpucheck-`.
- A shader module's label names its source as the linker sees it: `accumulate/vertex`, `mix/compositeFragment`. Until Task 6 it names today's concatenated module (`accumulate`, `composite`, …).

No test: labels and a dev-only log cannot fail on a bug that gpu-check misses.

- [ ] Logger, export, sweep. `grep` the create calls again: each has a `label`.
- [ ] Gates. Commit.

### Task 3: The wesl-shaders skill and its CLAUDE.md line

**Files:** `.claude/skills/wesl-shaders/SKILL.md` (create), `CLAUDE.md` (modify, **in this worktree only**: the main checkout's CLAUDE.md has uncommitted owner edits, so never touch it there).

**Behaviour:** copy skymap's skill and adapt it.

Keep, with paths retargeted to `packages/explorer/src/services/mosaicOverlay/shaders/`:
- the four gotchas (#4 shows this repo's root `vitest.config.ts`, with `weslToml`);
- `enable` after imports; duplicate `@builtin(position)`;
- of the math and binding traps, only multiply-by-zero in a bisect and `'auto'` layouts;
- File layout and moves, rewritten:
  - the families and the `lib/fullscreen.wesl` vertex rule;
  - `probes/` is compute-only;
  - the hand-sweep list for a move: `import package::`, `?static` specifiers, `wesl.toml`, `vite.config.ts`, `vitest.config.ts`, the parity test's paths and READMEs (there is no `move-files` here);
- Mitigations (logger path `packages/shared/src/services/gpu/shaderCompileLogger.ts`, labels);
- TS ↔ WESL parity, pointing at `lib/constants.wesl` and this repo's parity test;
- versions pinned; the linker checklist; For orchestrators.

f32 accuracy shrinks to its method (distance-or-lens, bisect, emulate in TS, count ulps) plus this repo's own landmines:
- projection's algebraic Aitoff (Metal fast-math trig drifts ~0.9 device px at fov 0.25°);
- the bit-compare finite and saturated tests (fast-math folds `x != x`).

Drop as skymap-only: CameraUniforms, f32 denormals in Mpc, renormalising after `invModel`, wgpu-matrix, tool leaf symlinks, `galaxy-renderer:probe`, the `perf` skill. "Working on a WGSL change" points at gpu-check and seam-check as the shader tests.

The CLAUDE.md line goes in "Project conventions":
`- **Shaders are WESL**: \`.wesl\` linked by \`weslStaticPlugin\` (\`?static\`), folder shape and names enforced by tests; invoke the [\`wesl-shaders\`](.claude/skills/wesl-shaders/SKILL.md) skill before editing one.`

- [ ] Write both. Commit (docs only; no gates needed beyond `npm run format:check`).

## The move (behaviour-preserving steps)

### Task 4: Rename in place

**Files:** every `.wgsl` under `shaders/` (`git mv` → `.wesl`, same folders), `tools/gpuCheck/page/checks/accumulate/{projection,satSeam}Probe.wgsl` (`git mv` → `shaders/probes/*.wesl`), `shaders/overlayShaders.constants.ts`, `tools/gpuCheck/page/checks/accumulate/{projectionCheck,satSeamCheck}.ts` (import specifiers only).

**Behaviour:** contents byte-identical. Still `?raw`, still concatenated. This commit exists so `git log --follow` survives the splits in Tasks 5–6.

- [ ] Rename; fix the `?raw` specifiers. Gates. Commit.

### Task 5: Reshape under `?raw` · review: yes

**Files:** the `.wesl` files from Task 4, `overlayShaders.constants.ts`, `gpu/pipelines.ts`, the two probe checks.

**Behaviour:** still concatenated, but each pipeline stage's string now holds exactly what its linked module will hold in Task 6, so every semantic edit is pixel-gated before linking starts:
- `skyToClip(view: View, anchor: vec3f, offset: vec3f)` takes the view as a parameter. The `view` binding leaves `projection` for the accumulate vertex stage and the projection probe, which binds it at g0 b0 as today.
- The blur loop moves into each tap's file, written as one `blur(pos, along)` per file over `lib`'s `blurReach(sigmaPx)` and `gaussianWeight(step, sigmaPx)`. Keep today's expression order (`sum += exp(-0.5 * x * x) * tap(...)`, `x = f32(step) / sigma`) so the arithmetic compiles the same. The taps take their texture as a parameter: `outsideTexture(tex, texel)`, `texelOrZero(tex, texel)`. The texel tap's string carries `fsAcross` + `fsDown`, the contrast tap's only `fsAcross`.
- Fullscreen passes get the `FullscreenOut` varying and read `in.pos`. Entries become `vs` / `fs` / `fsAcross` / `fsDown`, and `pipelines.ts` follows.
- `chroma` splits its two entries' helpers so that `fsDown` reads only `source`.

No new test: gpu-check is the test.

- [ ] Reshape. Gates (this is where a pixel drift would show). Commit.

### Task 6: Link · review: yes

**Files:** `shaders/**` (to the §Proposed layout), `overlayShaders.constants.ts` (delete), `gpu/pipelines.ts`, `gpu/frameLoop.ts`, `tools/gpuCheck/page/harness/checkPipelines.ts`, `tools/gpuCheck/page/checks/accumulate/{projectionCheck,satSeamCheck}.ts`. Comment and README sweep: `utils/pack{View,Display,BlurFrame}.ts`, `mosaicOverlay.constants.ts`, `@types/PackedDisplay.ts`, `gpu/outputBindGroup.ts`, `utils/display/{curveSamples,frame/chromaFrame,frame/contrastFrame}.ts`, `utils/fields/drawnStep.ts`, `processingRecipes/steps/input/fadeStep.constants.ts`, `tests/{display/frame/contrastFrame,overlay/packDisplay}.test.ts`, `tools/{gpuCheck,seamCheck}/README.md`, `tools/gpuCheck/gpuCheck.constants.ts`, `tools/seamCheck/page/geometry/screenOf.ts`.

**Behaviour:**
- Split the flat files into the layout. Add `import package::…` lines at the top of each file and turn every `?raw` into `?static` of a root stage file. Delete the concatenation.
- Before deleting `overlayShaders.constants.ts`, print what it injects: a throwaway `tsx -e` that joins its strings. Paste each declaration into `lib/constants.wesl` **verbatim**: the same literal text and the same typed or untyped form, so f32 rounding is unchanged. The table below is that text as of `9e6fbc5`. Only two names change: `CHUNK_GUTTER` → `GUTTER_PX` and `BLUR_REACH_SIGMAS` → `LOCAL_CONTRAST_PAD_SIGMAS`, because a mirror carries its TS twin's name.
- The probes import from `lib` and keep their own bindings. `PROBE_WORKGROUP` becomes a const in `projectionProbe.wesl`.
- The old header's tables are distributed to the file that declares each struct: View → `lib/projection`, Display → `lib/display`, BlurFrame → `lib/blur`, Layer + vertex buffers → `accumulate/io`, Group/Anchor + composite/anchor/display targets → `mix/io`, blur/chroma targets → `blur/io`, output bindings → `output/fragment`. The TS pack files and constants cite the new homes.
- Shader-module labels become `<folder>/<file>`.
- `localContrastPipelines(device)` replaces the `blurPipelines(device, LOCAL_CONTRAST_WGSL, …)` calls in `frameLoop.ts` and `checkPipelines.ts`, and `blurPipelines` stops being exported, so no `?static` import exists outside `pipelines.ts` and the probe checks.

| WESL const | declaration (verbatim) | TS export |
| --- | --- | --- |
| `MASK_SATURATED` | `const MASK_SATURATED: u32 = 1u;` | `data/utils/source/source.constants` |
| `SAT_FULL_PX` | `const SAT_FULL_PX: f32 = 0.7071067811865476;` | `mosaicOverlay.constants` (`Math.SQRT1_2`) |
| `SAT_FEATHER_PX` | `const SAT_FEATHER_PX: f32 = 1.5;` | `mosaicOverlay.constants` |
| `SCREEN_MAX` | `const SCREEN_MAX = 0.999;` | `mosaicOverlay.constants` |
| `LUMA` | `const LUMA = vec3f(0.2126, 0.7152, 0.0722);` | `mosaicOverlay.constants` |
| `LUMA_MIN` | `const LUMA_MIN = 0.00001;` | `mosaicOverlay.constants` |
| `LOCAL_CONTRAST_FLOOR` | `const LOCAL_CONTRAST_FLOOR: f32 = 0.0001;` | `utils/display/display.constants` |
| `COVERAGE_LOW` | `const COVERAGE_LOW: f32 = 0.5;` | `utils/display/frame/frame.constants` |
| `COVERAGE_FULL` | `const COVERAGE_FULL: f32 = 0.99;` | `utils/display/frame/frame.constants` |
| `GUTTER_PX` | `const GUTTER_PX = 1i;` | `data/utils/levels/levels.constants` |
| `CHROMA_SNR_CAP` | `const CHROMA_SNR_CAP: f32 = 100;` | `mosaicOverlay.constants` |
| `BALANCE_MIN_SPAN` | `const BALANCE_MIN_SPAN: f32 = 0.0001;` | `utils/display/display.constants` |
| `LOCAL_CONTRAST_PAD_SIGMAS` | `const LOCAL_CONTRAST_PAD_SIGMAS: f32 = 3;` | `utils/display/frame/frame.constants` |
| `CONTRAST_PIVOT` | `const CONTRAST_PIVOT = 0.5;` | `mosaicOverlay.constants` |
| `CHROMA_MAX` | `const CHROMA_MAX = 0.33;` | `mosaicOverlay.constants` |
| `CORE_WHITE_LUMA_LOW` | `const CORE_WHITE_LUMA_LOW: f32 = 0.8;` | `mosaicOverlay.constants` |
| `CORE_WHITE_LUMA_HIGH` | `const CORE_WHITE_LUMA_HIGH: f32 = 0.95;` | `mosaicOverlay.constants` |
| `PROBE_WORKGROUP` (`probes/projectionProbe.wesl`) | `const PROBE_WORKGROUP = 64u;` | `tools/gpuCheck/gpuCheck.constants` |
| `CURVE_LINEAR`, `CURVE_LOG` | `const CURVE_LINEAR = 1u;` `const CURVE_LOG = 2u;` (moved verbatim from `pixel`) | `CURVE_CODES.linear`, `.log` |
| `COMBINE_LUPTON`, `COMBINE_SCREEN` | `const COMBINE_LUPTON = 0u;` `const COMBINE_SCREEN = 2u;` | `COMBINE_CODES.lupton`, `.screen` |
| `COLORMAP_AFMHOT`, `COLORMAP_GREY` | `const COLORMAP_AFMHOT = 1u;` `const COLORMAP_GREY = 2u;` | `COLORMAP_CODES.afmhot`, `.grey` |
| `SOFTEN_NOISE` | `const SOFTEN_NOISE = 1u;` | `SOFTEN_CODES.noise` |

Watch for the WESL parser rejecting today's `};` after a struct. If it does, drop the `;`, which means nothing in WGSL.

- [ ] Split, link, delete, sweep. `grep -rn "wgsl\|overlayShaders\|?raw" packages/explorer/src tools` returns only prose meaning the language.
- [ ] A dev-mode typo in one `.wesl` shows `[<folder>/<file>] WGSL COMPILE ERROR …` in the page console. Revert the typo.
- [ ] Gates. Commit.

## Constants, names, guards

### Task 7: Parity test

**Files:** `packages/explorer/tests/services/mosaicOverlay/shaderConstants.parity.test.ts` (create).

**Contract:** a row table `[weslFile, name, tsValue: number | readonly number[]]`, one row per entry in Task 6's table. `readWeslConst(file, name)` parses `const NAME(: type)? = <literal>;`. A literal is a number with optional exponent and `u`/`i`/`f` suffix, or `vec3f(a, b, c)`. Paths resolve from `process.cwd()`.

- [ ] `each mirrored WESL constant equals its TS export`: `it.each(rows)`, `toEqual(tsValue)`. Hand-check that it fails when one literal in `lib/constants.wesl` is changed.
- [ ] `lib/constants.wesl declares nothing without a parity row`: the orphan direction. `constants.wesl` holds only TS-owned values, and shader-owned consts (`TINY`, `SEAM_BAND`, the OKLab matrices) stay beside their code.
- [ ] Gates. Commit.

### Task 8: Names · review: yes

**Files:** every `.wesl` under the shader root.

**Behaviour:** no declared name (a `let`/`var`/`const`, a fn parameter or a `for` index) is ≤ 2 characters, except `uv`, `in`, `up`, `ao` and `PI`. Today that is 104 offenders in the overlay and 2 in the probes. Examples: `d: Display` → `display` (in lib, where no binding shadows it), `at` → `texel`, `n` → `normalised`, `k` → `tap`, `M1`/`M2` → `OKLAB_M1`/`OKLAB_M2` (their inverses follow: `OKLAB_M1_INV`, `OKLAB_M2_INV`). Domain words, never register-style (`w2`, `mu`).

**Landmine:** a rename must not shadow a global the function later reads. In a fragment file `display` is the binding, so a local there needs another name. gpu-check is the guard.

- [ ] Rename. A throwaway run of skymap's `weslNames` regex over the root reports 0 (Task 9 makes it permanent).
- [ ] Gates. Commit.

### Task 9: Convention tests

**Files:** `tests/conventions/shaderFolderShape.test.ts`, `tests/conventions/weslNames.test.ts` (create; ports of skymap's).

**Behaviour:** the same logic and messages, with the shader root `packages/explorer/src/services/mosaicOverlay/shaders/`. `ALLOWED` is empty in both (`[]` / `{}`) and keeps its stale-row test, so it can only shrink.
- `shaderFolderShape`: a folder whose `.wesl` declares `@vertex` has an `io.wesl`, `@vertex` only in `vertex*.wesl` and `@fragment` only in `fragment*.wesl` / `*Fragment.wesl`. Top-level `lib/` is skipped, and `probes/` is compute-only so out of scope.
- `weslNames`: the declaration and parameter regexes and `SHORT_WORDS` exactly as skymap's.

- [ ] Both pass on the tree. Hand-check: an `@fragment` added to an `io.wesl`, and a `let x` added anywhere, each fail with the file named.
- [ ] Gates. Commit.

## Review Focus

1. **Pixel drift from a semantic edit.** Task 5 is where it can happen: the blur loop's expression order, `skyToClip`'s view parameter and the `FullscreenOut` varying. Task 8's renames can shadow a global. gpu-check and seam-check numbers against the baseline are the evidence.
2. **A mirror that rounds differently.** Task 6's `lib/constants.wesl` must keep the injected literal text and its typed or untyped form. An untyped `const` is abstract and converts at use, so retyping it as `f32` is a behaviour change.
3. **Bind-group layouts.** The `'auto'` pipelines (resolve, anchor, blur, chroma, output) now derive their layout from two modules. Each binding's group and number must stay as today: `outputBindGroup`, `createAnchorPass` and `createChromaPasses` build against them.
4. **A linker failure that only fires at module creation.** Every pipeline is built by gpu-check's `checkPipelines` and the frame loop. A clean `tsc` proves nothing.

## Definition of Done

- **Deliverables:**
  - `tools/vite/weslStaticPlugin.ts` (+ test) registered in `packages/explorer/vite.config.ts` and the root `vitest.config.ts`, plus `packages/explorer/wesl.toml`.
  - `wesl@0.7.26`, `smol-toml@1.9.0`, `tinyglobby@0.2.17` exact-pinned.
  - `packages/shared/src/services/gpu/shaderCompileLogger.ts`. No bare `createShaderModule` remains, and every GPU resource has a `label`.
  - The shader tree exactly per §Proposed layout, with no `.wgsl`, no `?raw` shader import and no `overlayShaders.constants.ts`.
  - `lib/constants.wesl` + `shaderConstants.parity.test.ts`; `shaderFolderShape.test.ts` and `weslNames.test.ts` with empty `ALLOWED`.
  - `.claude/skills/wesl-shaders/SKILL.md` and its CLAUDE.md line.
- **Observable behaviours:**
  - gpu-check output equals the baseline line for line (adapter and frame-cost ms aside).
  - seam-check output equals the baseline for both fields in all seven modes.
  - A `.wesl` typo in dev logs the labelled compile error and the linked WGSL.
  - Editing a `lib/*.wesl` in dev hot-reloads the overlay.
- **Deferred:**
  - The output histogram (its own plan; `output/` is its home).
  - skymap's `minifyStaticWgslPlugin`.
  - WESL conditions and `?link`.
  - Sourcemaps for linked WGSL.
  - A convention test for `label:`.
  
## Owner rulings (2026-12-15: all four as recommended)

1. **Families or one folder per pass.** The plan uses four families (`accumulate`, `mix`, `blur`, `output`: three fullscreen `vertex.wesl` files). The alternative is seven pass folders, which means seven `vertex.wesl` and seven `FullscreenOut` copies. Recommended: families, because each family's passes change together.
2. **Probes inside the shader root (`probes/`).** The alternative is a gpuCheck-owned `wesl.toml` with leaf symlinks into `lib/`, plus a second plugin instance. Recommended: `probes/`, because it needs one toml, no symlinks and no bundle cost.
3. **One `lib/constants.wesl` for TS-owned values, named as in TS** (`CHUNK_GUTTER` → `GUTTER_PX`, `BLUR_REACH_SIGMAS` → `LOCAL_CONTRAST_PAD_SIGMAS`). Recommended: it is one canonical home, and it makes the orphan check possible.
   _Radar note:_ if 4 is ruled out, the display codes are TS-owned values left outside `constants.wesl` with no test, which breaks the rule that 3 sets. Ruling 4 in is what keeps 3 whole.
4. **Seven more parity rows for the already hand-mirrored display codes**: `CURVE_LINEAR`/`CURVE_LOG` ↔ `CURVE_CODES`, `COMBINE_LUPTON`/`COMBINE_SCREEN` ↔ `COMBINE_CODES`, `COLORMAP_AFMHOT`/`COLORMAP_GREY` ↔ `COLORMAP_CODES` and `SOFTEN_NOISE` ↔ `SOFTEN_CODES`. They would move to `lib/constants.wesl`. `FADE_ON` has no TS twin (`packDisplay` writes a literal 1). Recommended: yes, because `packDisplay` and the shader already share these codes with no test between them.
