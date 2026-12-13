# Seam check: no step where skycells meet

`npm run seam-check` is the owner's seam acceptance check ("press-image parity"): it measures
the mosaic the app actually draws, not a screenshot judged by eye. It needs a running explorer
dev server (which builds the float levels), the skycell API and a GPU, so it is not in CI.

```bash
npm run seam-check -- --url http://[::1]:5173 [--shots <dir>]
```

It opens the app in headless Chromium on the real GPU (`tools/shot/launchGpuChromium`), logs the
WebGPU adapter and refuses a software one. Then it imports `page/seamPage.ts` through Vite, so it
shares the running app's store and saga context, and drives the app as a person would: it selects
the 2x2 block `142p27x58y39`, `x59y39`, `x58y40`, `x59y40` (NGC 2862, program 1020; the y39 row is
visit 3, the y40 row visit 4) in F106, F129 and F158 under the default preset (opacity 1) and waits
at each zoom until every coadd is measured and draws the view's one target level. At each zoom it
measures three modes (`SEAM_MODES`): `fixed` softness, `noise` softening, and `fade` (noise with
the fade at k 2), since softness and the fade read σ and must match across every line too.
It reads the overlay canvas back (8-bit sRGB, what a person sees) and projects the block's lines
with a CPU twin of `projection.wgsl` (which the GPU check pins to Aladin).

| row | measures | passes when |
| --- | -------- | ----------- |
| `drawn <zoom>` | the level every coadd draws, inferred from fetched chunks | one level, coarse >= 3, fine <= 1 |
| `seam <mode>:<zoom> bg-on <A\|B>` | per channel, the medians of 4 px strips on each side of a shared boundary (2 px clear of corners), in each of 4 equal stretches along it (`SEAM_SEGMENTS`) | every stretch's step <= 1 sigma (`SEAM_STEP_MAX_SIGMA`), sigma = 1.4826 MAD of both strips pooled, each about its own median |
| `seam <mode>:<zoom> bg-off <A\|B>` | the same with the Background step off | reported only: it shows the step the offsets remove |
| `crack <mode>:<zoom> <A\|B>` | pixels on the boundary +-1 px | none transparent |
| `geometry <mode>:<zoom>` | strips along the block's outer edges | >= 90% drawn inside and transparent outside (a 1 px projection error drops one to <= 75%); coarse zoom only |
| `chunk <mode>:fine <cell> L<l>` | chunk borders inside each cell at the fine zoom | as `seam` |
| `switch <mode>:fine-><mode>:switch` | the same small sky regions at level 1 and level 2 | as `seam` |

Cold, the 12 coadds build first (about 16 s each, three at once); warm, it takes a few minutes. The last
line tallies each mode (the three `drawn` rows count in every mode), then the total.
`--shots <dir>` writes each zoom's view and a 1:1 crop at each boundary, Background on and off.
