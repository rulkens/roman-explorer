# ADR 0001 — A WebGPU canvas above Aladin draws the float mosaic

- **Status:** Accepted
- **Date:** 2026-12-12
- **Decision-makers:** project owner (overlay ruling 2026-12-12), controller
- **Supersedes:** —
- **Superseded by:** —
- **Related:** [float-tiles plan](../superpowers/plans/completed/2026-12-12-float-tiles.md), [float-tiles design](../superpowers/specs/completed/2026-12-12-float-tiles-design.md) (rows 2 and 9), [ADR 0002](0002-recipe-as-data.md)

## Context

The v0 mosaic was PNG tiles handed to Aladin Lite. That path cannot mix N filters per colour, cannot apply a processing recipe, and bakes a stretch into 8 bits. The float-tiles effort streams float32 levels and colours them on the GPU, so something other than Aladin has to draw, and it has to stay glued to Aladin's sky as the visitor pans, zooms and rolls.

An overlay spike measured the two open questions: where the projection runs, and when the overlay draws.

- CPU `world2pix` and a WGSL AIT projection agree to at most 0.32 device px (the floor of the spike's measurement), from fov 2° down to 0.01°, through pan, rotate, goto bursts, drag and wheel. The WGSL, run in f64, matched `world2pix` to 0.0000 px from fov 0.05° to 120°.
- Timing, not projection, decides lag. A perpetual `requestAnimationFrame` loop started after `A.aladin()` showed 0 stale frames. Hooking `aladin.view.redrawClbk` (private) also showed 0 of 635. Aladin's `positionChanged` / `zoomChanged` events plus rAF showed one stale frame per drag start (164 px for about 8 frames), because the events are throttled to 100 ms and fire before render. A rAF registered before Aladin's was one frame late on wheel.
- Two projection traps. A 2D screen rotation is 15 px off at fov 60°, so the rotation must roll the sphere before projecting. Metal's f32 `atan2` / `asin` drift 0.87 px at fov 0.25°.

## Decision

**A transparent, premultiplied WebGPU canvas sits above Aladin, projects the sky itself in WGSL, and is redrawn from its own rAF loop registered after `A.aladin()`.** Aladin keeps the sky, the catalogues and the interaction; the overlay only draws pixels.

- **Projection in the vertex shader.** The CPU computes in f64 each cell's anchor, the rotation taking the view centre to +x with Aladin's roll applied to the sphere, and each anchor's view vector. Vertices carry f32 offsets from the anchor. The shader uses the algebraic AIT, not `atan2` / `asin`. AIT only: the app's projection is fixed (`SKY_PROJECTION`).
- **Frame loop.** One rAF loop reads the view each frame and draws only when the view, scene, textures or display changed. The overlay never subscribes to Aladin events: `aladin.on` keeps one callback per event and the sky adapter's `watchView` already holds them.
- **Placement.** The canvas is inserted before `aladin.view.catalogCanvas` (no z-index), `pointer-events: none`, sized from `aladin.view.width/height` times `devicePixelRatio` (Aladin floors its div size). Outlines, hover and the selection box stay above it.
- **Private reads are confined.** `catalogCanvas`, `width` and `height` are Aladin internals. They are read in one place, `services/skyAdapter/aladin/overlayHost.ts`, behind the `OverlayHost` type (`insertCanvas`, `readView`). The overlay sees only that.
- **Committed check.** `npm run gpu-check` reads the shader's clip output back and compares every on-canvas skycell corner with `aladin.world2pix` across fov 2° to 0.01° at rotations 0° and 30°. Result: at most 0.0009 device px (limit 0.5), on a real Metal adapter, never a software one. A mutation (clip x scaled by 1.0005) raised the error to 0.45 px, so the check can fail. It is not in CI.
- **Seams, as acceptance.** The committed `npm run seam-check` (12 coadds, a 2×2 block in three filters, coarse and fine zoom, across a visit change) reads the overlay canvas back and requires the median step across every shared boundary to stay within the per-pixel noise (σ = 1.4826 MAD). Result: 56 of 56 pass; with Background on the worst step is 0.34σ (one 8-bit level), with it off 1.4σ to 17σ. This is the acceptance for "seamless", not a screenshot.
- **Highlights and saturated cores.** A saturated star core builds as +Infinity, no data stays NaN. The shader swaps a +Infinity tap for the stretch's white before the bilinear mix, and the output pass (the frame's last) divides RGB by its maximum when it exceeds 1, so a bright star keeps its hue and its core draws white, not a hole. An enclosed NaN island counts as saturated only when the median of its finite rim is at least 100 MJy/sr (measured: sky holes have rims under 66, real cores 168 and up); size cannot separate them.
- **Previews.** MAST previews stand in until floats arrive, drawn by the same pipeline. Each cell levels its preview from its own coadd's histogram (p2 / p98, the tile offset folded in) once the manifest is known, and before that (always, in previews-only mode) from its own sky: a preview is clipped at p98, so only its median, (p50 − p2) / (p98 − p2), is measurable from it, and the spread falls back to NGC 2862's. One field's constants for both mis-levelled every other field.
  - **Note, 2026-12-14:** our own preview pyramid (L3–L5 of the float levels, `npm run build-previews`) replaced the MAST previews, and the quick-look path was removed. See `packages/docs/superpowers/specs/completed/2026-12-14-preview-pyramid-design.md`.

Not decided here: how production delivers tiles (grill Q6 stands for production), a WebGPU-less fallback, other projections.

## Consequences

### Positive
- One renderer. The Aladin PNG path, `buildTile`, `composeLayers` and the CPU compose are deleted.
- Render edits (stretch, colour, opacity) change uniforms only and answer within a frame with no request.
- Projection error is measured (at most 0.001 px), and the seam claim has a number.

### Negative
- WebGPU is required; without it a notice replaces the controls. After device loss the visitor reloads the page; the view lives in the URL and the processing recipe in localStorage, so nothing is lost.
- Placement and sizing depend on Aladin's private fields. An Aladin upgrade can move them; the gpu-check catches projection drift, not a missing field, so the first symptom is a failing `overlayHost`.
- The gpu-check measures against a second Aladin built with the app's projection, because the adapter hands out no `world2pix`. Aladin options that do not affect the projection are not covered.
- At fov 0.05° and 0.01° the check sees one corner each.

### Neutral / forward-looking
- The overlay is the only consumer of the view each frame; a different sky engine would need only a new `OverlayHost`.
- A dev-time HMR remount of `SkyView` can add a second overlay canvas; production is unaffected.

## Phase E note (2026-12-13): display target and f16 chunks

The resolve now ends at a display target (`rgba16float`) and a separate output pass finishes it to the canvas, so neighbourhood steps can read the composite (see ADR 0002's Phase E note). Chunks reach the GPU as `r16float` from manifest v4: the build stores f16, pre-gzipped, and the dev server serves the stored bytes with `Content-Encoding: gzip`; the client uploads the raw bits with no JS decode. Sampling stays the explicit `unfilterable-float` path with NaN-skipping bilinear. Spec: "Manifest v4".

## Implementation notes (non-binding)

Frame loop and projection live in `services/mosaicOverlay/` with WGSL under `shaders/`; the host in `services/skyAdapter/aladin/overlayHost.ts`; the checks in `tools/gpuCheck/` and `tools/seamCheck/`.

## References

- Overlay spike report (2026-12-12): projection and timing numbers above.
- gpu-check run: tasks 17 and 21b; seam-check run: task 21 (SDD folder, `task-17-report.md`, `task-21-report.md`, `task-21b-report.md`).
