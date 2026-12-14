---
name: wesl-shaders
description: Working with WESL (WebGPU Shading Extended Language) and roman-explorer's build-time linker (`weslStaticPlugin`, on the `wesl` library): .wesl import syntax, linker quirks, shader-module debugging, the shader folder layout and TS ↔ WESL constant parity. **Use this skill whenever you're editing a .wesl file under `packages/explorer/src/services/mosaicOverlay/shaders/`, debugging an "Invalid ShaderModule" or "unexpected token" error from the WGSL compiler, adding a module to `shaders/lib/`, moving shader files, or wiring `weslStaticPlugin` into a Vite or Vitest config, even if the user doesn't mention WESL.** The gotchas here are linker-level constraints that aren't documented upstream and silently produce broken or unlinked WGSL.
---

# WESL shader gotchas

These are the places the `wesl` linker (0.7.26) is stricter than the WESL spec suggests, plus the wiring this repo needs. `?static` imports are linked at build time by `tools/vite/weslStaticPlugin.ts`, which emits the WGSL as a JSON string (so backticks in shader comments are harmless). It reads `packages/explorer/wesl.toml` (`include`, `root`). Re-test the linker gotchas on every `wesl` version bump.

Shaders live in `packages/explorer/src/services/mosaicOverlay/shaders/` (the toml's `root`), shared modules under `shaders/lib/`; paths below are relative to it.

## The four gotchas

### 1. The package prefix is the literal token `package`

Inside `.wesl` files, the import-path root is the literal string `package`, not the `package.json` name.

```wgsl
// Right
import package::lib::pixel::stretch;

// Wrong: "module not found"
import explorer::lib::pixel::stretch;
```

The linker hard-codes it (`fileToModulePath(rootModuleName, "package", false)` in `node_modules/wesl/dist/index.js`).

### 2. Imports must live at the top of the file

The linker only resolves `import` statements that appear before the first declaration. An import placed near its call site leaves the name unbound, and the link fails with `unresolved identifier '<name>'`, at build time, in the shader that imports it. Fix: move every `import` to the top of the file.

### 3. Imports name a symbol FROM a module, not a file

The LAST segment of an import path is the function, struct or const; everything before it is the module path. `import package::lib::pixel::stretch;` looks for `stretch` inside `lib/pixel.wesl`, never for a file `lib/pixel/stretch.wesl`.

So `lib/` holds **one cohesive multi-function module per file** (`lib/pixel.wesl`: the per-pixel maths), never one function per file (`package::lib::pixel::stretch::stretch` is noise).

Two more rules follow from how the linker emits modules:

- **An entry point keeps its name only when declared in the root file.** An imported `@vertex`/`@fragment` may be renamed, so `lib/` modules hold plain functions and each stage file declares its own entry.
- **Lib modules take what they read as parameters**, with no `@group/@binding` of their own: `skyToClip(view, anchor, offset)`, `texelOrZero(tex, texel)`. The binding lives in the stage file that owns it.

### 4. Vitest doesn't inherit Vite plugins

Registering the plugin in `packages/explorer/vite.config.ts` is not enough: Vitest's transform runs its own plugin chain, so the root `vitest.config.ts` registers it again, with the toml's path:

```ts
// vitest.config.ts
import { defineConfig } from 'vitest/config';
import { weslStaticPlugin } from './tools/vite/weslStaticPlugin';

export default defineConfig({
    plugins: [weslStaticPlugin({ weslToml: 'packages/explorer/wesl.toml' })],
    test: { include: ['packages/*/tests/**/*.test.ts', 'tests/**/*.test.ts'] },
});
```

The root `npm test` runs `vitest run --configLoader runner` (as the explorer's scripts load `vite.config.ts`), so the plugin's extensionless imports resolve. Without the registration, Vitest fetches `.wesl` files and rolldown parses them as JavaScript: "expected a semicolon" or "unexpected token", a JS parse error, not a shader error. gpu-check and seam-check have no Vite config of their own: they import page modules through the running explorer dev server (`/@fs/`), so the explorer's plugin links their shaders.

## An `enable` directive goes AFTER the imports

WGSL wants `enable …;` before every declaration, but the linker stops resolving imports once it has seen one: with an `enable` above the `import` lines, the imports reach the browser unlinked (`unexpected token` on each `import`, then the "Invalid ShaderModule" cascade). Put the `enable` directly below the imports; the linked output still carries it ahead of all declarations.

## Runtime-only failure: duplicate @builtin(position)

Declaring `@builtin(position)` twice in one entry point (on an input struct member and again on a bare parameter) fails ONLY at module creation: the build and the linker both pass, and `device.createShaderModule` rejects it. Read the position from the struct (`in.pos`) and delete the bare parameter. The dev-mode compile logger (below) shows the real error behind the "Invalid ShaderModule" cascade.

## Math and binding traps

- **Multiply-by-zero does not neutralise a read in a bisect**: `0.0 * NaN` and `0.0 * Inf` are NaN. Replace the call with a literal (`let h = 0.0;`).
- **`layout: 'auto'` bind groups are not interchangeable**: two pipelines with `'auto'` on the same `@group(N)` get distinct layouts, and a bind group built for one fails validation on the other. Build each bind group against its consumer's own `getBindGroupLayout(N)` (as `outputBindGroup`, `createAnchorPass` and `createChromaPasses` do), or use one explicit `GPUPipelineLayout`. Moving a binding between modules must keep its group and number.

## f32 accuracy

f32 carries ~7 digits (ε ≈ 6e-8), and an expression's error is ε times its LARGEST intermediate, so the danger is subtracting two big, nearly equal numbers. A narrow field of view doesn't cause these bugs; it magnifies something that sat sub-pixel before.

How to find and prove it:

1. **Distance or lens?** If only the narrow view breaks, it's precision.
2. **Bisect on the GPU**: switch terms off one at a time (with literals, see above) until the drift goes.
3. **Emulate f32 in TS**: a scratch script that wraps every op in `Math.fround`, against the same maths in f64. The probe numbers are the evidence; they go in the PR.
4. **Count ulps**: how many distinct f32 values does the input take across the feature's screen footprint? Fewer than the pixels it spans means banding.

This repo's own landmines:

- **Projection is algebraic Aitoff** (`lib/projection.wesl`): no `atan2`/`asin`, because Metal's fast-math f32 trig drifts ~0.9 device px at fov 0.25°, growing as 1/fov. `anchor` arrives from the CPU in f64, so the f32 error scales with the small offset. Keep both when touching it; gpu-check's `projection-*` checks hold it to world2pix.
- **Finite and saturated tests compare bits** (`lib/sampling.wesl`: `bitcast<u32>(x) & 0x7f800000u`), because fast-math folds `x != x` and `isinf`-style tests away. Never "simplify" them back.

## File layout and moves

- **One folder per shader family**, each with `io.wesl` (its varyings, structs and target tables) + `vertex.wesl` + fragments: `accumulate/` (the mesh pass), `mix/` (composite, anchor, resolve), `blur/` (Gaussian blurs and chroma's box passes), `output/` (the last pass onto the canvas). Variants are extra fragments over one vertex (`mix/compositeFragment.wesl`, `mix/anchorFragment.wesl`, `mix/resolveFragment.wesl`). A pass-type `if` inside a shared fragment is the wrong split: it belongs in `gpu/pipelines.ts`, the only TS file that names shader files.
- **One fullscreen vertex rule**: the corner maths is `lib/fullscreen.wesl::fullscreenClip(vertexIndex)`, a plain function. Each fullscreen family's `vertex.wesl` wraps it in its own `@vertex fn vs`, and its `io.wesl` declares `FullscreenOut { @builtin(position) pos: vec4f }`, repeated per family because WESL has no re-export.
- **`lib/`**: plain functions, structs and consts; no bindings, no entry points. A `.wesl` that declares a struct the CPU packs carries its byte-layout table in its header (first line says so).
- **`probes/` is compute-only**: run by gpu-check alone, never imported by the app, so never bundled.
- Ground a new layout in the existing tree and checkpoint it with the owner for anything beyond a one-file tweak. No register-style locals (`g0`, `w2`, `mu`): `tests/conventions/weslNames.test.ts` enforces names and `tests/conventions/shaderFolderShape.test.ts` the split (`io.wesl`, `@vertex` only in `vertex*.wesl`, `@fragment` only in `fragment*`/`*Fragment.wesl`); their `ALLOWED` lists only shrink.
- **A shader move needs a hand sweep** (there is no `move-files` here): `import package::…` lines, TS `?static` specifiers, `wesl.toml`, `packages/explorer/vite.config.ts`, `vitest.config.ts`, the parity test's paths, and the gpuCheck and seamCheck READMEs.

## Mitigations

- **`createShaderModuleWithDevLog(device, code, label)`** (`packages/shared/src/services/gpu/shaderCompileLogger.ts`): every shader module in app and tools goes through it. The linked output carries no sourcemap, so compiler line numbers point into the LINKED WGSL; in dev it logs each error with its offending line, then the whole linked WGSL.
- **`label:` everywhere**: every shader module, pipeline, layout, bind group, buffer, texture and sampler has one, so a console error names the resource instead of "(unlabeled)". Kebab-case `<pass>-<role>` (`accumulate-pipeline`, `group-target`), tools' prefixed `gpucheck-`; a shader module's label is its source as the linker sees it (`mix/compositeFragment`).

## TS ↔ WESL constant parity

`?static` linking is pure build-time text linking: there is NO value injection from TS into the shader. TS stays authoritative: every TS-owned value is hand-mirrored under its TS name in `lib/constants.wesl`, and `packages/explorer/tests/services/mosaicOverlay/shaderConstants.parity.test.ts` pins each pair in both directions (each mirror equals its TS export; nothing in `constants.wesl` lacks a row). Shader-owned consts (`TINY`, `SEAM_BAND`, the OKLab matrices) stay beside their code. Keep a mirror's literal text and its typed or untyped form: an untyped `const` is abstract and converts at use, so retyping it as `f32` changes the rounding.

## Versions pinned

- `wesl@0.7.26` (with `smol-toml@1.9.0` and `tinyglobby@0.2.17` for the plugin), exact-pinned in the root `package.json`.

Re-test gotchas 1–3 on every `wesl` bump: they're linker behaviour that may change upstream.

## When the linker gives you an error

Before debugging the shader itself:

1. `unresolved identifier`? An `import` below the first declaration (gotcha #2): hoist it.
2. `module not found`? The prefix must be `package::` (gotcha #1), and the last path segment names a symbol in a module, not a file (gotcha #3).
3. `npm test` fails but `npm run build` passes? (gotcha #4) `vitest.config.ts` is missing `weslStaticPlugin`.

If none apply, it's a real WGSL bug: read the linked output via the dev-mode logger to see what reached the compiler, then work it as below.

## Working on a WGSL change

WGSL fixes fail more often than TS fixes and nothing type-checks the maths, so go slower than in TS:

- **List the failure modes before editing**: NaN paths, hard cutoffs, seams, additive magnification. If a change makes it worse, revert first, then think.
- **The shader tests are gpu-check and seam-check** (`npm run gpu-check -- --url <dev>`, `npm run seam-check -- --url <dev>`; see their READMEs under `tools/`). They run the real pipelines headless on the GPU, against the running dev server. A refactor must leave every PASS/FAIL line and number identical; a clean `tsc` proves nothing, because a linker failure fires only at module creation.
- **Tint probe when the mechanism is uncertain**: a temporary uncommitted tint (labelled `TEMP DIAGNOSTIC -- DO NOT COMMIT`) colour-coding the competing hypotheses; one look over HMR shows the edit reaches the GPU and which path fires. Revert it before tuning.
- Don't edit anything the dev server watches while a gpu-check or seam-check run is in flight: HMR reloads the page under it.

## For orchestrators

Linker failures stay silent until a pipeline is built, so an implementer that never saw this checklist reports success on a clean `tsc`. Step 1 of every shader brief: "invoke the `wesl-shaders` skill before editing any `.wesl` file", with the gotchas that apply to that task inlined. Read the produced `.wesl` yourself before accepting it.
