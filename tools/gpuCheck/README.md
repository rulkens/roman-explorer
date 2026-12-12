# GPU check: the overlay's shaders on the real GPU

`npm run gpu-check` runs the float overlay's WGSL where it actually runs, on the GPU, and
compares the result with values worked out by hand. The shaders have no unit test, so this is
their test. It needs a running explorer dev server and a GPU, so it is not in CI.

```bash
npm run gpu-check -- --url http://[::1]:5173
```

It opens the app origin in headless Chromium on the real GPU (`tools/shot/launchGpuChromium`),
prints the WebGPU adapter (`requestAdapter().info`) and refuses a software or fallback adapter.
Then it imports `page/nanBilinearCheck.ts` in the page through Vite (`/@fs/<path>`), so the
shader sources come from the app's own `?raw` imports.

| check                 | draws                                                       | passes when                                                    |
| --------------------- | ----------------------------------------------------------- | -------------------------------------------------------------- |
| `nan-bilinear`        | a 2x2 r32float texture `[1, NaN, 3, 5]` onto a 4x4 target   | texel (1, 1) is the bilinear mean of 1, 3, 5 renormalised (1e-4) |
| `nan-all-transparent` | a texture of four NaN                                       | every target alpha is 0                                        |

Each line reads `<check> PASS|FAIL <what was measured>`; exit 1 on any FAIL, a WGSL error or no
hardware adapter.
