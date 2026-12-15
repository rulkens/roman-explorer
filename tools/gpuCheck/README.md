# GPU check: the overlay's shaders on the real GPU

`npm run gpu-check` runs the float overlay's WGSL where it actually runs, on the GPU, and
compares the result with values worked out by hand. The shaders have no unit test, so this is
their test. It needs a running explorer dev server and a GPU, so it is not in CI.

```bash
npm run gpu-check -- --url http://[::1]:5183
```

It opens the app origin in headless Chromium on the real GPU (`tools/shot/launchGpuChromium`),
prints the WebGPU adapter (`requestAdapter().info`) and refuses a software or fallback adapter.
Then it imports each page check (`PAGE_CHECKS`: `page/checks/accumulate/nanBilinearCheck.ts`, `page/checks/frame/resolveCheck.ts`, `page/checks/accumulate/projectionCheck.ts`, `page/checks/accumulate/noiseCheck.ts`, `page/checks/frame/groupsCheck.ts`, `page/checks/frame/finishCheck.ts`, `page/checks/frame/contrastCheck.ts`, `page/checks/frame/balanceCheck.ts`, `page/checks/frame/chromaCheck.ts`, `page/checks/output/histogramCheck.ts`, `page/checks/accumulate/backgroundCheck.ts`, `page/checks/accumulate/saturationCheck.ts`, `page/checks/accumulate/satSeamCheck.ts`, `page/checks/cost/frameCostCheck.ts`, `page/checks/tile/tileSeamCheck.ts`; their shared helpers sit in `page/harness/`)
in the page through Vite (`/@fs/<path>`), so the shader sources, uniform packing and pipelines come
from the app's own modules, and every member is a level chunk, its f16 bits uploaded through the overlay's own `createTextures` (`page/harness/uploadMember.ts`); the shader skips its gutter ring. The groups, screen, luminance, noise and balance cases run a whole frame through the
overlay's own `encodeFrame` (`page/harness/groupOnce.ts`) then `encodeFullscreen`, so they prove the app's pass order, not a
copy of it. Every resolved case reads the output pass (`page/harness/output/outputOnto.ts`) after the resolve's half-float
display target, as the canvas does. The page is retina (dpr 2), so projection errors are in device px.

| check                      | draws                                                                                                                                                              | passes when                                                                 |
| -------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------ | --------------------------------------------------------------------------- |
| `nan-bilinear`             | a chunk whose 2x2 core `[1, NaN, 3, 5]` sits in a NaN gutter, onto a 4x4 target                                                                                                          | texel (1, 1): r is the bilinear mean of 1, 3, 5 renormalised (1e-4), g (the finite count) 1 |
| `nan-all-transparent`      | a chunk of NaN only                                                                                                                                              | every target g (the finite count) is 0, so the composite discards it       |
| `inf-white`                | the same with `[1, +Infinity, 3, 5]` (a saturated tap)                                                                                                             | the saturated tap counts as the stretch's white, not as no data (1e-4)      |
| `background-plane` | a constant 1.0 chunk (sky 0, spread 1) under the draw background (0.2, 0.4, −0.2), onto a 4x4 target | texel (1, 1) at uv 0.375: n = 1 − (0.2 + 0.4·(−0.125) − 0.2·(−0.125)) = 0.825 (1e-4) |
| `highlight-hue`            | the resolve and output pass over one rgba16float texel of linear (3, 1.5, 0.75), past white                                                                                        | the bytes are sRGB of (1, 0.5, 0.25), hue kept (±1)                         |
| `lupton-black`             | the resolve and output pass, Lupton linear from black -0.1 to 0.9, over a texel of mean -0.05 (below 0, above black)                                                               | each channel less black, scaled by the stretch: sRGB of (0.08, 0.05, 0.02) (±1) |
| `lupton-softness` | the resolve and output pass, Lupton asinh 0 to 2 at display softness 1, over a texel of mean 1 whose softness target holds 0.4 at alpha 2 | the stretch used softness 0.2: sRGB of asinh(5) / asinh(10) (±1) |
| `noise-fade` | a level-1 chunk draw of v 1.0 over sky 0.9, pooled σ 0.4 at level 0 and 0.1 at level 1, fade k 2, linear, add, through the composite | rgb 0.1 · smoothstep(0, 2, 1) = 0.05, alpha 1 (1e-3, half floats) |
| `noise-soften` | v 1.9 over sky 0.9 at gain 2, pooled σ 0.1 at level 0 and 0.4 at level 1, asinh 0 to 4, noise softening at 2 σ | composite rgb asinh(10) / asinh(20) and the r16float softness target 0.2, the gain left out of the knee (1e-3) |
| `noise-soften-exposure` | the same at filter gain 1 and exposure 1 stop | the same values: exposure doubles n and leaves the knee at the filter's noise (1e-3) |
| `groups-mean-stretch` | two filters of one colour group, chunk values 0.2 and 0.6 (sky 0, spread 1), asinh 0 to 1, softness 0.1, add: accumulate into the group target, then the composite | rgb asinh(4) / asinh(10) = 0.69865 (the stretched mean, not the mean of stretches 0.65630), alpha 1, softness 0.1 (1e-3) |
| `groups-missing-member` | the same with the 0.2 member NaN | rgb asinh(6) / asinh(10) = 0.83109: a missing member never darkens its group (1e-3) |
| `groups-lupton` | the same two members (0.2, 0.6) under combine lupton, the default preset's path: accumulate, composite, then the resolve and output pass into rgba32float | composite rgb W · mean(n) = 0.4 unstretched, alpha 1, softness 0.1; resolved sRGB of asinh(4) / asinh(10): 0.85358 (1e-3) |
| `screen-two-groups` | two groups of one filter each, W 0.5 grey, linear 0 to 1, values 0.6 and 0.4, combine screen, composited, then the resolve and output pass into rgba32float | sRGB of 1 − 0.7 · 0.8 = 0.44: 0.6944 (1e-3) |
| `screen-missing-group` | the same with the 0.4 member NaN | sRGB of 1 − exp(−(−ln 0.7) / 0.5) = 0.51: 0.7419, coverage renormalised (1e-3) |
| `luminance-weight-amount-1` | two grey groups (W 0.5 each) of one filter each, at n 0.25 and 0.5, the second with luminance weight 1, linear 0 to 1, add, amount 1: its group pass sums the weighted sample into the luminance target, then the resolve and output pass into rgba32float | the luma 0.375 set to 0.5, chromaticity kept: sRGB 0.7354 (1e-3) |
| `luminance-weight-amount-half` | the same at amount 0.5 | luma mix(0.375, 0.5, 0.5) = 0.4375: sRGB 0.6926 (1e-3) |
| `luminance-weight-no-data` | the same at amount 1 with the weighted member NaN | no luminance lands; the first group alone, 0.25: sRGB 0.5371 (1e-3) |
| `luminance-mix-weights` | 'All mixed filters': A at n 0.2 weighing 4/3, B at n 0.6 weighing 2/3 | the luminance target's r / g is their weighted mean, 1/3 (1e-3) |
| `finish-identity-<rgb>` | the resolve and output pass over a cleared composite texel of seven colours (in range, grey, over range, one channel over, one alone, a negative channel, black), add, every finishing step absent, into rgba32float | the output with no finishing step: the colour over max(1, peak), clamped, sRGB (1e-3) |
| `finish-saturation-0` | the same over linear (0.5, 0.2, 0.1) at saturation 0 | grey at its OKLab L 0.6433: 0.6433³ = 0.2662, sRGB 0.5528 (1e-3) |
| `finish-vibrance-half` | linear (0.5, 0.25, 0.125) (OKLab C 0.081) at vibrance 0.5 | chroma × 1 + 0.5 · (1 − C / 0.33) = 1.377: sRGB (0.78636, 0.51344, 0.29730) (1e-3) |
| `finish-curve` | grey 0.125 (L 0.5) through curve knots [0, .35, .6, .8, 1] | the middle knot, L 0.6: 0.216, sRGB 0.5021 (1e-3) |
| `finish-curve-between-knots` | grey 0.244140625 (L 0.625, mid-segment) through the same knots | the Hermite: L 0.703125, sRGB 0.62427 (1e-3; 0.63561 without the segment width on the tangents) |
| `finish-contrast-2` | grey 0.015625 (L 0.25) at contrast 2 | L 0.5 · 0.5² = 0.125: 0.001953, sRGB 0.02523 (1e-3) |
| `finish-contrast-2-above-pivot` | grey 0.421875 (L 0.75) at contrast 2 | L 1 − 0.5 · 0.5² = 0.875: 0.669922, sRGB 0.83782 (1e-3) |
| `contrast-absent-identity` | local contrast's blur passes and output pass over a 64 × 32 rgba32float screen of linear (0.5, 0.25, 0.125) and a base view (`contrastFrame`, σ 9″) holding a step, contrast at the identity (compress 0, detail 1) | every pixel the finish identity: sRGB (0.7354, 0.5371, 0.3886) (1e-3) |
| `contrast-flat-to-the-edge` | a flat grey 0.5 screen and base, compress 0.5, knee 0.25 | every pixel, the outermost rows included: 0.5 · 2^−0.5, sRGB 0.629083 (1e-3) |
| `contrast-edge-gaussian` | a grey 0.05 \| 0.8 step on a base pixel boundary, compress 0, detail 0 (the output's luma is then 2^b) | the base across the middle row follows log2 0.05 + 4 Φ(x / σ) (2e-2) |
| `contrast-hole-rim` | the flat field of `contrast-flat-to-the-edge` with a 12 × 12 px coverage hole in screen and base | every pixel on the hole's rim equals the far field, sRGB 0.629083 (1e-3) |
| `balance-sky-neutral` | three one-filter groups (blue, green, red primaries), asinh 0 to 2, add, noise softening at 2σ with σ a different share of each spread, balance on; every filter drawn at its median (the sky anchor) | the resolve's display-linear rgb is neutral at the sky anchor's hand luma 0.175351 (1e-3, half floats) |
| `balance-sky-neutral-exposure` | the same at exposure 1 stop | neutral at the exposed anchor's luma 0.289958: the anchor pass takes the exposure, or the sky draws bluish (0.2813, 0.2906, 0.3115) (1e-3) |
| `balance-white-neutral` | the same, every filter at its high percentile (the white anchor) | neutral at the white anchor's luma 0.855309 (1e-3) |
| `balance-sky-neutral-mixed` | the anchor pass's other branches: blue a two-filter group, combine Lupton, F146 in the green group with luminance weight 1 at amount 1, every filter at its median | neutral at the luminance filter's own stretch, asinh(1) / asinh(50) = 0.191384 (1e-3) |
| `balance-two-hues-bicolour` | blue and red only, at their medians | green synthesised: the sky is neutral, r = g = b, no NaN (1e-3) |
| `balance-black-to-black` | the three groups with every filter at its layer's sky (n = 0, so every channel stretches to 0), balance on | balance runs through (0, 0): black stays (0, 0, 0) (1e-3); the line through the two anchors alone gave (0.029, −0.005, −0.038) |
| `balance-black-to-black-no-sky` | the same, with red's median at its low percentile, so red's sky anchor stretches to 0 | red runs (0, 0) to its white anchor: black stays (0, 0, 0) (1e-3) |
| `balance-continuous-at-sky` | every filter just under, then just over its median (p50 · (1 ∓ 2⁻¹⁰), f16) | no jump at the sky anchor's kink: the two differ by their f16 steps' slope alone, 2.3e-3 (5e-3) |
| `balance-absent-identity` | the three groups at their medians, balance off | the unbalanced, bluish sky (0.150512, 0.180133, 0.201127) (1e-3) |
| `chroma-fade-weakest-group` | three primary groups, linear 0 to 1, add: R and G at n 0.6 with σ 0.06 (SNR 10), B at n 0.3 with σ 0.2 (SNR 1.5), chroma fade 3 | half the chroma about luma 0.57834: display-linear (0.58917, 0.58917, 0.43917) (1e-3) |
| `chroma-fade-off-identity` | the same at fade 0 | (0.6, 0.6, 0.3) (1e-3) |
| `chroma-fade-no-sigma` | the same with B carrying no σ | B claims the SNR cap: no fade, (0.6, 0.6, 0.3) (1e-3) |
| `chroma-luma-exact` | a 64 × 32 screen of varied colours at 1″ per px, colour noise radius 3″ (factor 2, σ 1.5), through the chroma blur and the output pass | every pixel's output luma equals its input's (1e-3) |
| `chroma-flat-identity` | the same over a flat (0.5, 0.3, 0.1) | every pixel stays (0.5, 0.3, 0.1) (1e-3) |
| `chroma-checker-flat` | a checkerboard of (0.5, 0.3, 0.1) and a second hue at its luma, full confidence, in 2 px squares offset 1 px, at colour noise radius 7″ (factor 4, σ 1.75): every 4 × 4 coarse block holds both hues equally, but its central 2 × 2 is one | every pixel is the two hues' mean: the box passes average the whole block, not the 4 texels at its centre (1e-3) |
| `chroma-hole-rim` | the flat field with a 12 × 12 px coverage hole | no rim pixel is tinted: each stays the flat colour (1e-3) |
| `chroma-off-identity` | the varied screen at radius 0 | the finish identity: every pixel its input (1e-3) |
| `coverage-full-identity` | the varied screen at coverage 0.995, radius 0 | above COVERAGE_FULL the fill never acts: every pixel its input (1e-3) |
| `coverage-isolated-neutral` | the varied screen at coverage 0.4 everywhere | no pixel lends a hue: grey at each pixel's own luma (1e-3) |
| `coverage-hole-rim` | the holed flat field at radius 0 (the fill alone) | no rim pixel is tinted (1e-3) |
| `coverage-sliver-takes-neighbour-hue` | the flat field with a 6 px band of red-only data at coverage ⅓ | each band pixel's chroma is the field's (2e-2), its luma its own (1e-3) |
| `histogram-known-counts` | the output pass (`outputOnto`: `outputBindGroup`, `encodeFullscreen`; then `createHistogramCount`, `createHistogramReadback`) over an 8 × 8 rgba32float display target in four 4 × 4 quadrants, display-linear black, white, (0.5776, 0.1274, 0) and a coverage-0 quadrant, finish at the identity, opacity 1, onto rgba8unorm; the counts through the readback's own `markDrawn`, `poll` (the count pass, `histogram/compute.wesl`) and `subscribe` | total 48 (the coverage-0 quadrant uncounted); red 16 at levels 0, 200, 255, green 16 at 0, 100, 255, blue 32 at 0 and 16 at 255, 0 elsewhere; clip shadows 32 / 48, highlights 16 / 48 (exact) |
| `histogram-matches-target` | the same | the target's bytes of the covered pixels, counted per channel, equal the bins level for level (exact) |
| `clip-tint-shadows` | the same at `clipInspect` 1 | the black and the colour quadrants read (0, 0, 255), the white one its untinted bytes, the bins as in `histogram-known-counts` (exact) |
| `clip-tint-highlights` | the same at `clipInspect` 2 | the white quadrant reads (255, 0, 0), the others their untinted bytes, the bins as in `histogram-known-counts` (exact) |
| `clip-tint-both-highlights-win` | a 1 × 1 target of display-linear (1, 0, 0) at `clipInspect` 3 | it reads (255, 0, 0): the highlight tint is drawn last (exact) |
| `sat-infinity-white` | three primary groups (linear 0 to 1, add) through the whole frame and the output pass: green and blue 0.96, every red tap +Infinity | √½ px from each tap, sat 1; red reads white, so (1, 0.96, 0.96), luma 0.9685 past the gate's 0.95: display white (1, 1, 1) (1e-3) |
| `sat-mask-bit-white` | the same with finite red taps 0.96, each carrying MASK_SATURATED | display white (1, 1, 1): the mask bit alone saturates (1e-3) |
| `sat-filled-ordinary` | the same with MASK_FILLED alone | an ordinary pixel, however near white: (0.96, 0.96, 0.96) (1e-3) |
| `sat-far-from-white-keeps-colour` | red 0.9 with MASK_SATURATED, green and blue 0.3 | luma 0.42756, under the gate's 0.8: the colour stays (0.9, 0.3, 0.3), no white disc (1e-3) |
| `sat-gate-half-way` | every group 0.875, red with MASK_SATURATED | luma 0.875, smoothstep(0.8, 0.95) 0.5: half way to white, 0.9375 (1e-3) |
| `sat-feather` | a 4 × 4 red chunk of 0.96 with texel (2, 2) +Infinity, 1.06066 px from the sample; green and blue 0.96 | red n 0.9625 (the tap's bilinear weight 0.0625 reads as white), luma past the gate, then sat 1 − smoothstep(√½, 1.5, 1.06066) = 0.58083 of the way to white: (0.98428, 0.98323, 0.98323) (1e-3); a stepped edge fails it |
| `sat-chunk-seam` | sampleFinite in a compute pass on two neighbouring chunks (2 × 6 px interiors, all 1.0) at the sky point they share: a saturated texel in A's gutter (B's interior), and one in A's interior past B's gutter | both chunks give sat 0.47262 at the gutter tap (1.118 px) and 0 at the far one (1.5 px; a 2 px feather gave A 0.333, B 0) (1e-4) |
| `sat-halo-keeps-colour` | the flat (0.5, 0.3, 0.1) screen with a 4 × 4 px core of (2, 0.2, 0.1) at sat 1, colour noise radius 3″, through the chroma blurs and the output pass | every pixel outside the core keeps the field's colour: the core left the chroma taps (1e-3) |
| `frame-cost` | a whole frame (`page/harness/cost/frameRig.ts`: the overlay's own frame renderer, `createFrameRenderer`, fed by `page/harness/checkDraws.ts`: `encodeFrame` over three groups, each a 512² chunk over the screen, the chroma passes, the coverage fill, the output pass) at 3456 × 2000 device px, at fov 0.5° and (`frame-cost-fov0.05`) zoomed in to 0.05°, where the box passes' factors are largest, GPU time by `timestamp-query` (`page/harness/cost/timeFrame.ts`) over 60 frames after 5 warm-up, colour noise (1.5″, fade 3) on and off | report-only, never fails on the number: prints the median ms of each and their difference (the spec estimates +0.5 to 1 ms). The accumulate's 9 value and 9 mask loads per fragment are in both frames, not isolated. A device without `timestamp-query` prints SKIP |
| `histogram-count-cost` | `frame-cost`'s fov 0.5° frame, chroma on, drawn once, then one `poll`'s count pass over the screen timed by `timestamp-query` (the bins' clear and the staging copy are outside any pass, so untimed) over 60 encoders after 5 warm-up | report-only, never fails on the number: prints the median ms, a read frame's extra over `frame-cost` (at most every `READBACK_INTERVAL_MS`). A device without `timestamp-query` prints SKIP |
| `tile-seams` | the renderer guarantee: one 640 × 384 frame at fov 0.4° through the overlay's own frame renderer (`createFrameRenderer`, fed by `page/harness/checkDraws.ts`) onto rgba32float, three primary groups of sawtooth fields with balance on and exposure 0.5 stop, local contrast (20″, compress 0.5, detail 1.5), colour noise 10″ (factor 3) and the coverage fill (factor 5, the blue member missing down the right), rendered whole and as 3 × 2 tiles each over its `renderWindow` and cropped; every inner window starts off both chroma grids (the check asserts it and prints the phases) | every pixel of every tile equals the whole render within 2⁻¹⁰ per channel |
| `tile-seams-control` | the same tiles rendered with no margin (window = tile) | some pixel within the margin of an inner edge differs from the whole render by more than 2⁻¹⁰: the check bites |
| `projection-fov<f>-rot<r>` | the corners of the real skycells near NGC 2862 (`/api/skycells`) through `lib/projection.wesl` in a compute pass, at fov 2, 0.5, 0.05, 0.01 deg and rotation 0, 30 deg | every on-canvas corner within 0.5 device px of Aladin's `world2pix`         |

The projection check builds its own Aladin (the app's `SKY_PROJECTION`) over the app, because the
sky adapter hands out no `world2pix`; it reads the view through the overlay's real `makeOverlayHost`.
It needs the skycell API (`wrangler dev`, behind Vite's `/api` proxy).

Each line reads `<check> PASS|FAIL <what was measured>`; exit 1 on any FAIL, a WGSL error or no
hardware adapter.
