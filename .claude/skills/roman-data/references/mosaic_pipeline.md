# Mosaic pipeline (L2 -> L3 co-add with romancal)

**Source:** `notebooks/mosaic_pipeline/mosaic_pipeline.ipynb` — https://github.com/spacetelescope/roman_notebooks/blob/main/notebooks/mosaic_pipeline/mosaic_pipeline.ipynb

## Use it for
- How do I combine several L2 images into one L3 mosaic?
- What does an L3 file contain (data/context/err/weight) and in which units?
- How do I build an association (ASN) file?
- How do I run romancal pipelines in memory, skipping steps?
- What are Roman L3 "sky cells" / tessellation?

## Data
- Input: four overlapping L2 `_cal.asdf` from one detector, program 1006 (`r0100601001001003010/023/027/038_0001_wfi02_f106_cal.asdf`), streamed from MAST.
- Output: L3 co-add (`my_roman_mosaic_coadd.asdf`): `data` (MJy/sr), `context` (which inputs hit each pixel), `err`, `weight`. Optional L4 `_cat` / `_segm` if source_catalog step runs.
- Archive L3 will be tessellated into small overlapping sky cells (RDox "skymap tessellation"); this notebook does NOT use them (`resample_on_skycell=False`; tutorial to be updated).

## Stack
romancal>=1.2.0; romanisim>=0.16.0,<0.17; roman_datamodels>=1.2.0,<1.4; rad>=1.2.1,<1.3; asdf>=6.0,<7; astropy>=8.0.2,<9; asdf-astropy>=0.11.0; gwcs>=1.0.3,<2; s3fs>=2026.4.0; crds>=14.0.6; photutils>=3.0.0,<4; matplotlib>=3.9; numpy>=2.5.4; stpsf>=2.3.1; ipympl>=0.10.0.

## Recipe
1. Fetch: `af = missions.get_product(f); dm = rdm.open(af).copy()` for each L2.
2. `library = ModelLibrary(models)` (`from romancal.datamodels.library import ModelLibrary`).
3. ASN: `asn_from_list.asn_from_list([(i, 'science') for i in input_files], product_name='my_roman_mosaic', with_exptype=True, target='')`; `asn.member_ids`; `asn.dump()` -> JSON text.
4. Run: `result = MosaicPipeline.call(library, on_disk=False, save_results=False, resample_on_skycell=False, steps={'source_catalog': {'skip': True}})`; or pass the ASN JSON filename.
5. Unpack: `mosaic, catalog, segmentation = result[0], result[1], result[2]` (last two None if source_catalog skipped).
6. Steps in order: flux (DN/s -> MJy/sr), skymatch, outlier_detection (needs >1 input), resample (drizzle).
7. Single input: `steps={'skymatch': {'skip': True}, 'outlier_detection': {'skip': True}}`.
8. Display: `norm = simple_norm(mosaic.data, 'asinh', percent=99.5)`; `ax.imshow(mosaic.data, origin='lower', norm=norm)`.

## Gotchas
- Takes several minutes.
- Native pixel scale by default; small gap-filling dithers are not sub-pixel/PSF optimised, so no oversampling.
- Library/in-memory input works same as ASN file; ASN here is only documentation.
- Units change L2 (DN/s) -> L3 (MJy/sr).
- Requires CRDS access and heavy deps (romancal, stpsf); Python only.
- No tessellation demo yet: do not assume file names or cell grid from this notebook.

## Browser / JS angle
- Does not port; the explorer should consume published L3 `_coadd.asdf` from MAST/S3 rather than build mosaics.
- JS reader facts for L3: arrays `data`, `err`, `weight`, `context` under `roman`; brightness in MJy/sr (no per-image DN/s conversion needed, unlike L2 which uses `meta.photometry`).
- L3 sky cells will be small tiles that overlap: a sky browser must handle adjacent/overlapping cells (see RDox skymap tessellation; layout not shown here).
- Stretch used: asinh, 99.5 percent clip, origin lower.
- Python prep is only needed for custom mosaics (Nexus).
