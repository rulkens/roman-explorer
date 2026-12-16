# Seam check: no step where skycells meet

`npm run seam-check` is the owner's seam acceptance check ("press-image parity"): it measures
the mosaic the app actually draws, not a screenshot judged by eye. It needs a running explorer
dev server (which builds the float levels), the skycell API and a GPU, so it is not in CI.

```bash
npm run seam-check -- --url http://[::1]:5183 [--shots <dir>]
```

It opens the app in headless Chromium on the real GPU (`tools/shot/launchGpuChromium`), logs the
WebGPU adapter and refuses a software one. Then it imports `page/seamPage.ts` through Vite, so it
shares the running app's store and saga context, and drives the app as a person would: for each
field it opens a fresh page, selects the field's 2x2 block in its filters under its preset (opacity 1)
and waits at each zoom until every coadd is measured and draws the view's one target level. At each zoom it
measures seven modes (`SEAM_MODES`): `fixed` softness, `noise` softening, `fade` (noise with
the fade at k 2), since softness and the fade read σ and must match across every line too, `contrast`
(noise with local contrast at radius 20″, compress 0.5, detail 1.2), since a detail gain above 1 amplifies any
step already in its input, `balance` (noise with the balance step on), whose per-channel slope can too, and
`chroma` (noise with the colour noise step at its default radius and fade 3), whose fade reads each level's σ
and whose blur runs over the screen, and `gradient` (noise with the gradient step on), whose plane each chunk
draws linearised.
It reads the overlay canvas back (8-bit sRGB, what a person sees) and projects the block's lines
with a CPU twin of `lib/projection.wesl` (which the GPU check pins to Aladin).

Both fields (`SEAM_FIELDS`) run every time, and each must pass on its own:

- `ngc2862`: `142p27x58y39`, `x59y39`, `x58y40`, `x59y40` (NGC 2862, program 1020) in F106, F129 and
  F158 under Spread hues. Flat sky; the y39 row is visit 3 and the y40 row visit 4, so two lines cross
  a change of visit and of sky level.
- `carina`: `160m57x55y30`, `x56y30`, `x55y31`, `x56y31` (program 1059, the core of the NASA Carina
  tuning block) in all seven filters under NASA Carina. Nebula crosses its lines, and the cavity's blue
  rim runs along `x55y30|x56y30`, so the metric must tell a seam from a gradient.

A seam moves one side of a line; a gradient in the sky moves both sides, by an amount that grows with
the distance from the line. So the `seam` and `chunk` rows fit a ramp across the line and test only
what the ramp cannot explain (`page/stats/rampStep.ts`):

- Each side gets a strip 6 px deep (`STRIP_PX`), and every pixel carries its depth d.
- Per depth row, pixels more than 3 sigma from the row's median (stars) are dropped
  (`CLIP_SIGMA`). The row's level is the mean of the rest.
- A line `level = c_side + beta * d` is fit to the row levels, with one slope shared by both sides.
  The step is `|c_A - c_B|`.
- Sigma is the rms of every kept pixel about its row's level. Means and rms, not medians and MAD,
  because the readback is 8-bit: a median moves in whole steps, and a MAD of 1 stands for any sigma
  from about 0.7 to 2.2.

| row | measures | passes when |
| --- | -------- | ----------- |
| `drawn <zoom>` | the level every coadd draws, inferred from fetched chunks | one level, coarse >= 3, fine <= 1 |
| `seam <mode>:<zoom> bg-on <A\|B>` | per channel, the ramp-fit step across a shared boundary (2 px clear of corners), in each of 4 equal stretches along it (`SEAM_SEGMENTS`) | every stretch's step <= 1 sigma (`SEAM_STEP_MAX_SIGMA`) |
| `seam <mode>:<zoom> bg-off <A\|B>` | the same with the Background step off | reported only: it shows the step the offsets remove |
| `crack <mode>:<zoom> <A\|B>` | pixels on the boundary +-1 px | none transparent |
| `geometry <mode>:<zoom>` | strips along the block's outer edges | >= 90% drawn inside and transparent outside (a 1 px projection error drops one to <= 5/6); coarse zoom only |
| `chunk <mode>:fine <cell> L<l>` | chunk borders inside each cell at the fine zoom | as `seam` |
| `switch <mode>:fine-><mode>:switch` | per channel, the medians of the same small sky regions at level 1 and level 2: the same sky twice, so no gradient to fit | step <= 1 sigma, sigma = 1.4826 MAD of both pooled, each about its own median |

Cold, the coadds build first (12 for NGC 2862 and 28 for Carina, about 16 s each, three at once);
warm, it takes a few minutes. The last lines tally each field by mode (the three `drawn` rows count in
every mode), each with its worst required step, then the total. `--shots <dir>` writes, under
`<dir>/<field>/`, each zoom's view and a 1:1 crop at each boundary, with Background on and off.
