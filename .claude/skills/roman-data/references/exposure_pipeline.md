# Exposure pipeline (L1 -> L2 with romancal), CRDS reference files

**Source:** `notebooks/exposure_pipeline/exposure_pipeline.ipynb` — https://github.com/spacetelescope/roman_notebooks/blob/main/notebooks/exposure_pipeline/exposure_pipeline.ipynb

## Use it for
- How do I calibrate an L1 ramp cube into an L2 rate image?
- How do I skip steps (source catalog, tweakreg) or change step parameters?
- How do I re-derive the WCS after editing pointing metadata?
- How do I use a specific reference file (dark, flat) in the pipeline?
- What shapes/units do L1 and L2 have?

## Data
- Input L1 `..._uncal.asdf` (`ScienceRawModel`), shape (N resultants, 4096, 4096) DN; program 1006: `r0100601001001003001_0001_wfi02_f106_uncal.asdf`; streamed from MAST.
- Output L2 `ImageModel`: (4088, 4088) DN/s, 4-px reference border removed. Pipeline returns tuple `(dm_l2, catalog, segmap)`; with save_results also an L1 WCS file. Spectroscopic mode yields only L2.
- Reference files come from CRDS (`crds://...`, Roman CRDS server roman-crds.stsci.edu).

## Stack
romancal>=1.2.0; romanisim>=0.16.0,<0.17; roman_datamodels>=1.2.0,<1.4; rad>=1.2.1,<1.3; astropy>=8.0.2,<9; asdf-astropy>=0.11.0; gwcs>=1.0.3,<2; s3fs>=2026.4.0; crds>=14.0.6.

## Recipe
1. Open L1: `dm_l1 = rdm.open(missions.get_product(l1_file)).copy()`.
2. Full run: `dm_l2, catalog, segmap = ExposurePipeline.call(dm_l1, save_results=False)` (several minutes).
3. Check step status: `dm_l2.meta.cal_step.source_catalog`.
4. Skip steps: `ExposurePipeline.call(dm_l1, steps={'source_catalog': {'skip': True}, 'tweakreg': {'skip': True}})`.
5. Save: `dm_l2.save('my_roman_l2_file.asdf')`.
6. Re-do WCS: edit `dm.meta.wcsinfo.ra_ref` (also `dec_ref`, `roll_ref`), then `romancal.assign_wcs.AssignWcsStep.call(dm)`; compare `result.meta.wcs(2043.5, 2043.5)` to the original.
7. Reference file override: `ref_files = crds.getreferences(meta, reftypes=['dark'], observatory='roman')` (meta keys `ROMAN.META.INSTRUMENT.NAME`, `.DETECTOR`, `ROMAN.META.EXPOSURE.TYPE`, `.START_TIME`), then `steps={'dark_current': {'override_dark': ref_files['dark']}}`.
8. Used references: `dm_l2.meta.ref_file.items()`.

## Gotchas
- Ramp fitting changes the data model shape; steps before it cannot be run after it and vice versa.
- Source-catalog runtime scales with number of sources.
- Duplicate `inverse_linearity` ref entry is a known issue; "INCOMPLETE" ref entries mean the step was skipped.
- Coarse WCS (before Gaia tweakreg) is built from `meta.pointing` / `meta.wcsinfo`; each detector has its own WCS with reference pixel at detector centre.
- A 1 arcsec RA shift at Dec -69.4 moves the sky position by only ~0.34 arcsec (cos Dec).
- 0-indexed pixel centre (2043.5, 2043.5).
- Use the OPS CRDS server unless you intend otherwise.

## Browser / JS angle
- Not portable (calibration needs romancal + CRDS). The explorer should read already calibrated `_cal` and L4 products from the archive.
- Useful for a JS reader: `meta.cal_step` flags, `meta.ref_file` provenance, `meta.wcsinfo` (ra_ref, dec_ref, roll_ref; coarse WCS inputs) and `meta.pointing`. wcsinfo is plain ASDF YAML, readable without GWCS, and could seed a TAN approximation per detector (inference; detector-specific distortion lives in the GWCS).
- L1 is a big cube (N x 4096 x 4096 DN) with a reference border; browsing L1 is unlikely to be worthwhile.
- Tweakreg aligns to Gaia, so `_cal` WCS may be coarse if the step did not run (check `cal_step.tweakreg`).
