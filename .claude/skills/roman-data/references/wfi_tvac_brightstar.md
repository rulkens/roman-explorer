# wfi_tvac_brightstar

**Source:** `notebooks/ground_test_analysis/wfi_tvac_brightstar.ipynb` (note: directory is `ground_test_analysis`, not `wfi_tvac_brightstar`; also has `activity_table.md`) — https://github.com/spacetelescope/roman_notebooks/blob/main/notebooks/ground_test_analysis/wfi_tvac_brightstar.ipynb

**Use it for:**
- How do I open an L1 (`_uncal.asdf`) ramp cube and look at individual read frames?
- How do I run only some RomanCal steps (dq_init, saturation, refpix, linearity) on a ramp?
- How do I show how signal builds up across frames of a ramp (frame differences)?
- How do I mask saturated pixels and their neighbours per frame using the CRDS saturation reference?
- How do I compute a per-pixel bias / "superbias" from dark ramps?
- How do I display DQ-flagged pixels in white on a cutout?

## Data
- Real ground-test data, WFI thermal vacuum (TVAC2, Fall 2023 / Spring 2024), Bright Star Saturation test: nine point sources ~4 to ~18 mag through F146 on SCAs 4 and 11. Simulator optics, not flight optics (rings are projector artifacts).
- L1 ramp cubes `*_uncal.asdf` (DN, 3-D: frames x rows x cols; ~55 frames) on public S3:
  `s3://stpubdata/roman/nexus/tvac/OTP00651_BrightStar_TV2b_R1_MCEB/Activity_22/TVAC2_TOHOTQUAL_WFISAT_20240506204523_WFI11_uncal.asdf` (mag 4 illuminated) and `Activity_40/..._WFI11_uncal.asdf` (3 final darks, exposures 16-18). Activity-to-test mapping in `activity_table.md`.
- Access (anonymous): 
  ```python
  fs = s3fs.S3FileSystem(anon=True)
  with fs.open(uri, "rb") as fb, asdf.open(fb) as af:
      dm = rdm.open(af).copy()
  ```
- CRDS saturation reference (`reftypes=['saturation']`, detector WFI04, context `roman-edit`) for per-pixel DN thresholds (4096x4096).
- Memory: needs a medium/large Nexus server, >26 GB RAM.

## Stack
(requirements.txt in `ground_test_analysis/`, shared with other ground-test notebooks) romancal>=1.2.0, romanisim>=0.16.0,<0.17, roman_datamodels>=1.2.0,<1.4, rad>=1.2.1,<1.3, asdf>=6.0,<7, astropy>=8.0.2,<9, asdf-astropy>=0.11.0, gwcs>=1.0.3,<2, s3fs>=2026.4.0, crds>=14.0.6, scipy>=1.17.1, matplotlib>=3.9. Notebook also imports numpy, `scipy.signal.convolve2d`.

## Recipe
1. Open L1 datamodels from S3 (`open_asdf_datamodel`), then `.close()` them.
2. Partial pipeline:
   ```python
   pipe_kwargs = {"save_results": False, "steps": {
       "dark_current": {"skip": True}, "rampfit": {"skip": True}, "assign_wcs": {"skip": True},
       "flatfield": {"skip": True}, "photom": {"skip": True},
       "source_catalog": {"skip": True}, "tweakreg": {"skip": True}}}
   res = ExposurePipeline.call(dm_illum, **pipe_kwargs)
   ```
   Effectively dq_init, saturation, refpix (IRRC), linearity run; result is a list-like (`results["illum"][0].data`, `.pixeldq`).
3. Superbias (diagnostic, not applied): per-pixel linear fit intercept over frames 1..N-1 in 512x512 chunks (`bias_intercept_from_cube(cube, drop_first=True, chunk=(512,512))`), median of 3 dark exposures. Check `results["illum"][0].meta.cal_step.refpix` first; if refpix already done, no bias subtraction needed.
4. Frame differences: `dm_cube[n] - dm_cube[1]` for n in [2, 27, 54].
5. Cutout: rows/cols 1900 +/- 256 of the cube: `dm_cube[:, row_0-256:row_0+256, col_0-256:col_0+256]`.
6. DQ mask: `bad = pixeldq != 0`; example bit mask `mask_bits = 1 | 2 | 16; good = (pixeldq & mask_bits) == 0`.
7. Saturation reference: `crds.getreferences(meta, reftypes=['saturation'], observatory='roman')`, `SaturationRefModel(path).data`; threshold array 4096^2 is cropped by 4 px per side (`sat_dn[4:-4, 4:-4]`) to match 4088^2 science frames; NaN = never saturates.
8. Per-frame masks: `sat = frames >= sat_dn`; 4-neighbours and diagonal neighbours via `convolve2d` with 3x3 kernels; "newly saturated" mask.
9. Mean slope image excluding saturated + 4-neighbour pixels (`make_mean_debiased_difference_image_dn`), then relative slope `diff[i-1] / mean_slope`.

## Visualisation
- Percentile stretch: `vmin, vmax = np.nanpercentile(B_median, [1, 99])` (bias); frame differences 2-98 percentile with one shared vmin/vmax over the panels and a shared colorbar ("DN").
- Flagged pixels as white: `cmap = plt.cm.viridis.copy(); cmap.set_bad(color="white")` with `np.ma.array(d, mask=bad)`.
- Saturation figure per frame, 3 panels: signal `imshow(cube[i]/1e3, cmap='inferno_r', vmin=0, vmax=80)`; relative slope `cmap='RdYlBu', vmin=0.75, vmax=1.25`; combined mask `sat*3 + nearby*2 + diagonal` with `cmap='magma_r'`.
- All with `origin="lower"`, `constrained_layout`, bold titles "SCA 11, Mag 4, frames n-1".

## Gotchas
- Not science imaging: L1 ramps and TVAC test hardware (rings and dark core in the PSF are test-set artifacts, not flight behaviour).
- >26 GB RAM needed; only the illuminated exposure is calibrated (loop `break`s after the first), darks are only used raw for the bias.
- Saturation reference is fetched for WFI04 with a fixed 2026-01-01 timestamp and context `roman-edit` while the data are SCA 11 (as written; flagged here as a possible mismatch, not explained in the notebook).
- Reference-pixel handling: threshold array 4096 vs data 4088; frame 0 (reset) dropped in fits.
- "Non-complete set of calibrations" explicitly; no flat/photom/WCS.
- DQ bit meanings: see romancal docs; only example bits (1|2|16) given.
- Pipeline failures are swallowed by try/except and print only a message.
- Updated 2026-12-07.

## Browser / JS angle
- Out of scope for the main imaging explorer (inference): L1 uncal ramps are huge (frames x 4096^2), ground-test only, and the main steps are Python/romancal.
- Portable ideas (inference): per-pixel DQ mask rendering (flagged pixels in white / NaN), frame-difference "ramp scrubber" for an L1 cube if ever exposed, shared percentile stretch (2-98%) across a panel strip, divergent `RdYlBu` for ratio images with fixed 0.75-1.25 limits.
- Note S3 path convention `s3://stpubdata/roman/nexus/tvac/...` is public/anonymous, same bucket as the simulations (see ccs_simulations).
- Needs Python prep for anything involving romancal steps or CRDS refs.
