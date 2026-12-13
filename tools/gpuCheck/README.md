# GPU check: the overlay's shaders on the real GPU

`npm run gpu-check` runs the float overlay's WGSL where it actually runs, on the GPU, and
compares the result with values worked out by hand. The shaders have no unit test, so this is
their test. It needs a running explorer dev server and a GPU, so it is not in CI.

```bash
npm run gpu-check -- --url http://[::1]:5173
```

It opens the app origin in headless Chromium on the real GPU (`tools/shot/launchGpuChromium`),
prints the WebGPU adapter (`requestAdapter().info`) and refuses a software or fallback adapter.
Then it imports each page check (`PAGE_CHECKS`: `page/nanBilinearCheck.ts`, `page/resolveCheck.ts`, `page/projectionCheck.ts`, `page/noiseCheck.ts`)
in the page through Vite (`/@fs/<path>`), so the shader sources, uniform packing and pipelines come
from the app's own modules. The page is retina (dpr 2), so projection errors are in device px.

| check                      | draws                                                                                                                                                              | passes when                                                                 |
| -------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------ | --------------------------------------------------------------------------- |
| `nan-bilinear`             | a 2x2 r32float texture `[1, NaN, 3, 5]` onto a 4x4 target                                                                                                          | texel (1, 1) is the bilinear mean of 1, 3, 5 renormalised (1e-4)            |
| `nan-all-transparent`      | a texture of four NaN                                                                                                                                              | every target alpha is 0                                                     |
| `inf-white`                | the same with `[1, +Infinity, 3, 5]` (a saturated tap)                                                                                                             | the saturated tap counts as the stretch's white, not as no data (1e-4)      |
| `highlight-hue`            | the resolve over one rgba16float texel that gain 2 lifts to linear (3, 1.5, 0.75)                                                                                  | the bytes are sRGB of (1, 0.5, 0.25), hue kept (±1)                         |
| `lupton-black`             | the resolve, Lupton linear from black -0.1 to 0.9, over a texel of mean -0.05 (below 0, above black)                                                               | each channel less black, scaled by the stretch: sRGB of (0.08, 0.05, 0.02) (±1) |
| `lupton-softness` | the resolve, Lupton asinh 0 to 2 at display softness 1, over a texel of mean 1 whose softness target holds 0.4 at alpha 2 | the stretch used softness 0.2: sRGB of asinh(5) / asinh(10) (±1) |
| `noise-fade`               | a chunk draw of v 1.0 over sky 0.9 with a 6x6 σ grid of 0.1, fade k 2, linear, add                                                                                 | rgb 0.1 · smoothstep(0, 2, 1) = 0.05, alpha 1 (1e-4)                        |
| `noise-soften`             | v 1.9 over sky 0.9, asinh 0 to 2, noise softening at 2 σ                                                                                                           | rgb asinh(5) / asinh(10) (1e-4) and the r16float softness target 0.2 (1e-3) |
| `noise-placement` | the noise-soften draw over a σ grid linear in column and row, the chunk covering core x 0.5–1, y 0.25–0.75 | softness 2 · σ at the chunk's own core point, 0.9875 (1e-3) |
| `projection-fov<f>-rot<r>` | the corners of the real skycells near NGC 2862 (`/api/skycells`) through `projection.wgsl` in a compute pass, at fov 2, 0.5, 0.05, 0.01 deg and rotation 0, 30 deg | every on-canvas corner within 0.5 device px of Aladin's `world2pix`         |

The projection check builds its own Aladin (the app's `SKY_PROJECTION`) over the app, because the
sky adapter hands out no `world2pix`; it reads the view through the overlay's real `makeOverlayHost`.
It needs the skycell API (`wrangler dev`, behind Vite's `/api` proxy).

Each line reads `<check> PASS|FAIL <what was measured>`; exit 1 on any FAIL, a WGSL error or no
hardware adapter.
