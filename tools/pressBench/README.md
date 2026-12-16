# Press bench: our render against NASA's release, per region

`npm run press-bench` renders each press field the way the app draws it and measures it against NASA/STScI's
release image, region by region: grain, colour around stars and in dust lanes, casts and large-scale colour
gradients, detail per scale and tone. **It flags defects; it is not a target** (owner: "we're creating art
here"). A preset may differ from NASA's on purpose, and a number that moved toward NASA's never overrides an
image that got worse. Nothing passes or fails a look; only a frame that cannot be registered fails.

```bash
pip install -r tools/pressBench/requirements.txt        # numpy, scipy, scikit-image >= 0.26, Pillow
npm run press-bench -- --url http://[::1]:<port> [--field orion] [--out <dir>] [--baseline write]
python3 -I -B tools/pressBench/metrics/score.py --self-test   # the maths on synthetic stars and images
```

It needs this checkout's dev server (with `packages/explorer/public/data/` from `npm run build-index`), the
skycell API, a GPU and `python3`, so it is not in CI. Output goes to `--out` (default
`shots/press-bench/<run>/`, gitignored): `<field>/report.md`, and per frame `<field>/<frame>/` with `ours.png`,
`ref.png`, `ref-registered.png`, `view.json`, `score.json` and the report's PNGs.

## Fields and references

`PRESS_FIELDS` in `pressBench.constants.ts` is the manifest: per field the public full-size JPEG's URL, its
release page, the credit line, the sha256 that pins it, the preset drawn, and its frames. The JPEGs (1.4 GB
together, the LMC's alone 1.26 GB) download on first use into the main checkout's `.data-cache/press-refs/`
(gitignored, shared by every worktree like the levels cache) and are never committed; a sha256 mismatch stops
the run. All six Roman first-images releases (2026-12-07) exist:

| field | AVM | frames | note |
| --- | --- | --- | --- |
| `orion` | none | centre, lanes, stars | view fitted once by star matching (below); the whole (1.7 deg) is over the cap |
| `fornax-a` | yes | full, core, field | |
| `carina` | yes | cavity | the whole image is over the 256-skycell cap |
| `galactic-centre` | yes | lanes | 3 deg at 3"/px: the whole is far over the cap, the crop upsampled |
| `abell-3128` | yes | full, core | |
| `lmc` | none | none | no NASA preset and no view yet; listed, not rendered |

A frame is a rect of the reference (fractions, y down). The whole image compares global structure and casts;
crops about `BENCH_WIDTH_PX` reference pixels wide compare at the JPEG's own resolution, where stars, their
rings and dust lanes are resolved.

## How a frame is drawn and scored

1. **View** (`avm/readAvm.ts`, the only AVM reader): AVM `Spatial.*` from the JPEG's XMP, its FITS pixels scaled
   from `ReferenceDimension` to the JPEG; else the field's hand-set `view`. `geometry/frameView.ts` centres the
   frame's rect, measuring the rotation at the rect's centre (north turns across a wide image).
2. **Render** (`pressBench.ts`, `page/benchPage.ts`): headless Chromium on the real GPU (Metal), WebGL renderer
   and WebGPU adapter logged, a software one refused. The page opens on the view at the frame's aspect,
   `BENCH_WIDTH_PX` wide; `benchPage` chooses the preset (opacity 1) and selects the frame's sky outline as a
   drawn box would. Drawn means the mosaic is ready and the overlay frame unchanged over `STABLE_POLLS` polls.
   The overlay is read back (alpha = drawn), not a screenshot, so Aladin's sky never mixes in.
3. **Register** (`metrics/register.py`): the JPEG crop resampled to our size starts at the identity; star ICP
   (difference-of-Gaussians peaks, mutual nearest neighbours under shrinking tolerances, trimmed least squares)
   fits an affine, then an order-2 polynomial (our sky is AIT, NASA's TAN). The median residual is reported;
   over 1.5 px the frame is not measured.
4. **Regions** (`metrics/regions.py`), from the registered reference so our defects cannot move them: star cores
   (half-max discs), rings (1–3 core radii), dust (L under its 64 px median by 1.5 local MAD, inside the
   nebula envelope), bright nebula (smoothed L over p70), background (smoothed L under p20).
5. **Measures** (`metrics/measures.py`), in OKLab on the 8-bit sRGB as seen, reported ×100:

| measure | regions | definition | watch |
| --- | --- | --- | --- |
| luma / chroma noise | background, nebula | robust σ of x − G₂(x), ours / NASA | grain, colour grain |
| star colour | rings | per star: mean ring ab, ΔE_ab and hue difference; chroma ours / NASA | colour lost or posterised |
| lane colour | dust | the same per pixel | colour lost in lanes |
| colour offset | every region | median ab offset, ours − NASA | an unintended cast |
| cast gradient | background | robust plane of L, a, b per image; Δab across the frame | a slope where NASA is flat |
| detail per scale | nebula, dust, stars | RMS of L's DoG 1–2, 4–8, 16–32 px, ours / NASA | smeared or overcooked |
| tone | every region | L at p5, p50, p95, ours − NASA | crushed blacks, clipped highlights |

The report shows each row's headline beside `baseline.json`'s (`--baseline write` replaces the scored frames'
entries, after the owner's review), plus side by side, the ab difference, the region masks, a cast map (the
large-scale hue, chroma stretched) and side-by-side crops where each region is densest.

## Orion's hand-set view

The Orion JPEG carries no spatial AVM. Its view in `PRESS_FIELDS` was found once: our render at a guessed view
(83.82, −5.39, fov 0.75°, rotation 0) was matched to the JPEG by a rotation and scale search over star pairs,
and the JPEG's centre and up direction were carried through our view to the sky (300 pairs, 0.25 px). The
bench's own registration then confirms it: the residual is in each Orion report.
