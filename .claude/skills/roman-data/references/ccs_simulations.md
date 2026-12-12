# ccs_simulations

**Source:** `notebooks/ccs_simulations/ccs_simulations.ipynb` — https://github.com/spacetelescope/roman_notebooks/blob/main/notebooks/ccs_simulations/ccs_simulations.ipynb

**Use it for:**
- Where do the public SOC simulated Roman data live on S3, and how are the files laid out?
- How do I find L2/L3 files covering a sky position, time range, filter or detector (manifest search)?
- How do I stream an L2/L3 ASDF or a `_cat.parquet` straight from S3 anonymously?
- Which preview/thumbnail PNGs exist for each exposure, and where?
- How do I find the input catalog (HEALPix) for a position?
- Why is the GBTDS simulation WCS wrong and how is it fixed?

## Data
- Simulated (Roman I-Sim -> RomanCal), downscaled Core Community Surveys. No time-variable sources. Public anonymous S3: `s3://stpubdata/roman/nexus/soc_simulations/`.
- GBTDS (Galactic Bulge Time-Domain Survey), program `r00340/`: `l1/` (`*_uncal.asdf`, DN), `l2/` (`*_cal.asdf`, DN/s), `*_preview.png`, `*_thumb.png`, `*_wcs.asdf` (L1 updated WCS). ~7.8 days, 4,891 exposures, 88,038 datasets (18 detectors each). Point sources only (Synthpop catalog). No L3/L4 on S3.
- HLWAS (High-Latitude Wide-Area Survey), program `r00342/`: `l1/`, `l2/`, `l3/` (`*_coadd.asdf`, MJy/sr, has `dm.context`), `l4/{l2_source_catalog,l2_segmentation_map,l3_source_catalog,l3_segmentation_map}/` (`*_cat.parquet`, `*_segm.asdf`). ~6 sq. deg, 3,780 exposures, 68,040 L1/L2 datasets, 184,784 L3 products (skycell tessellation; same skycell may repeat per visit). Imaging only (no grism).
- Input catalogs: `.../soc_simulations/input_catalogs/cat-{HEALPIX_ID}.fits` (FITS, nside=512, NESTED, Galactic frame; may not exist for every pixel).
- Manifests (ECSV, on Box, read with `Table.read(url)`): `gbtds_manifest.ecsv`, `hlwas_manifest.ecsv`, `hlwas_coadd_manifest.ecsv`.
  - L1/L2 columns: `wfi_ra, wfi_dec, wfi_pa, detector_ra, detector_dec, detector, optical_element, start_time, end_time, ma_table_id, exptime, pass, segment, observation, visit, exposure, l1_s3_uri, l2_s3_uri`.
  - L3 columns: `skycell_ra, skycell_dec, skycell_name, grouping, exptime, max_exptime, optical_element, l3_s3_uri`.
- File name pattern: `r0034001002001001025_0001_wfi10_f146_cal.asdf` (program, pass/segment/observation/visit/exposure, detector, filter).
- Sim software: GBTDS romanisim 0.12.0 / romancal 0.22.0, CRDS `roman_0043.pmap`; HLWAS romanisim 0.13.1 / romancal 0.23.0.dev, CRDS `roman_0046.pmap`.

## Stack
asdf>=6.0,<7, astropy>=8.0.2,<9, astropy_healpix>=2.0.0, healpy>=1.19.1, matplotlib>=3.9, numpy>=2.5.4, pandas>=3.0.3, pyarrow>=25.0.0, roman_datamodels>=1.2.0,<1.4, s3fs>=2026.4.0, rad>=1.2.1,<1.3, romancal>=1.2.0. Helper `fix_gbtds_wcs.py` (`update_wcs`) ships with the notebook.

## Recipe
1. Load manifest: `hlwas_manifest = Table.read('<box url>.ecsv')`.
2. Cone search: `SkyCoord(ra=manifest['detector_ra'], dec=manifest['detector_dec'], unit='deg')`; `target.separation(coords) <= 0.1*u.degree`.
3. Time search: `Time(manifest['start_time'])` compared with `Time('2027-07-10T00:00:00')`.
4. Metadata search: `np.isin(manifest['optical_element'], ['F106','F158']) & (manifest['detector']=='WFI13')`.
5. Stream a file:
   ```python
   fs = s3fs.S3FileSystem(anon=True)
   with fs.open(s3_uri, 'rb') as f:
       dm = rdm.open(f)
   ```
6. Preview PNG: `uri.replace('_cal.asdf', '_preview.png')`, `fs.get(prev_img, './')`.
7. Catalog from L3 URI: `uri.replace('l3/', 'l4/l3_source_catalog/').replace('_coadd.asdf', '_cat.parquet')`; `pd.read_parquet(f)`; or `pa.parquet.read_table(f)` and `cat.schema.metadata[b'roman.meta.exposure.start_time']`.
8. HEALPix input catalog: `hpy.pixelfunc.ang2pix(512, cdt.galactic.l.value, cdt.galactic.b.value, nest=True, lonlat=True)` or `HEALPix(nside=512, order='nested', frame=Galactic()).cone_search_skycoord(target, radius=3.5*u.arcmin)`.
9. Make L4 yourself: `romancal.step.SourceCatalogStep.call(dm, update_version=True, save_results=True)` (minutes; GBTDS finds only ~38k of millions of stars).
10. Fix GBTDS WCS: `update_dm = update_wcs(dm.copy())` (reads matching L1 metadata, re-runs AssignWcs); compare `dm.meta.wcs(2043.5, 2043.5)` old vs new.

## Visualisation
- L2 (GBTDS): `simple_norm(dm.data, vmin=0.25, vmax=75)` (default linear), `imshow(origin='lower')` full frame + 200x200 corner zoom.
- L3 (HLWAS): `simple_norm(dm.data, 'asinh', vmin=0.25, vmax=1)`; context image `imshow(dm.context[0], origin='lower')`.
- Catalog overlay: `cmap='gray_r'`, `asinh` vmin=0.25 vmax=0.5, cyan open circles (`scatter(x_centroid, y_centroid, facecolors='none', edgecolors='cyan', s=50, lw=1, alpha=0.5)`) for `is_extended` sources; zoom via `set_xlim/ylim(3000, 4500)`.
- Notebook mentions JDaviz as the interactive alternative. Stretches are "chosen arbitrarily".
- Provided figures: GBTDS 3-colour detector composite, footprints in Galactic (GBTDS) / RA-Dec (HLWAS), HEALPix count map.

## Gotchas
- GBTDS L2 WCS on S3 is wrong (random drift of up to tens of arcsec after Gaia alignment of a crowded field); fix via `update_wcs`.
- GBTDS L2 is over-corrected for dark decay, INL (~10 DN vertical striping), and WFI18 transient (~100 DN) because romanisim 0.12.0 did not simulate them; HLWAS includes them.
- Reference files were placeholders/ground-test based; dark rate placeholder.
- Sim files made with older package versions give benign warnings on open.
- Manifest lists ASDF only; PNG previews and `_wcs.asdf` found by name substitution or `fs.glob` (slow on big directories).
- Same L3 skycell name appears several times (per visit); `exptime` is the mean over non-zero pixels.
- Early-version romancal catalogs flag some bright stars as extended.
- Manifests live on Box (not S3); URLs are hard-coded in the notebook.
- Multi-detector exposures are 18 separate datasets each.

## Browser / JS angle
- Very relevant (inference): `s3://stpubdata/roman/nexus/soc_simulations/` is public/anonymous, so a browser can use `https://stpubdata.s3.amazonaws.com/roman/nexus/soc_simulations/...` range requests (check CORS; not shown in the notebook). `_preview.png`/`_thumb.png` per L2/L3 are ready-made thumbnails for a browse grid.
- Manifest ECSV can be pre-converted to JSON/parquet and used for client-side cone/time/filter search (haversine on `detector_ra/dec`, `skycell_ra/dec`). This is the natural index for the app.
- `_cat.parquet` for overlays (`x_centroid`, `y_centroid`, `is_extended`) readable with a JS parquet reader; `_segm.asdf` for masks.
- Display recipes to port: `asinh` for L3 coadd (vmin 0.25, vmax 0.5-1 MJy/sr), linear/asinh with fixed limits for L2 (DN/s).
- Needs Python prep: the GBTDS WCS fix (romancal AssignWcs; precompute corrected WCS offline), HEALPix input-catalog lookup (healpy; portable via a JS HEALPix lib), SourceCatalogStep.
- Mark: inferred that GBTDS sky positions in the browser would be wrong if read from S3 `meta.wcs` unless corrected.
- Out of scope: pipeline reprocessing, input-catalog science.
