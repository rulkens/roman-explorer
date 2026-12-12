# Data discovery and access (MAST + S3 streaming)

**Source:** `notebooks/data_discovery_and_access/data_discovery_and_access.ipynb` — https://github.com/spacetelescope/roman_notebooks/blob/main/notebooks/data_discovery_and_access/data_discovery_and_access.ipynb

## Use it for
- How do I find Roman exposures for a program / detector / filter?
- How do I list the products (L1/L2/L4, catalogs, WCS, PNG) for one dataset?
- How do I open a Roman file without downloading it?
- How do I read the L4 source catalog (Parquet)?
- Where do the OpenUniverse simulated images live and how are they addressed?

## Data
- Real commissioning data, program 1006 ("WFI Photometric and Astrometric Performance"), in MAST. All Roman data public, no token.
- Per dataset (`fileSetName`): L1 `_uncal` ramp cube, L2 `_cal` rate image, L4 `_cat.parquet` catalog, `_segm.asdf` segmentation map, guide-window data, WCS info, preview PNG, reference files.
- `productLevel` column in query results lists levels present (e.g. 1, 2, 4).
- Filename pattern: `r0100601001001003001_0001_wfi02_f106_cal.asdf` (program 5 digits, execution plan 2, pass 3, segment, observation 3, _exposure 4, detector, filter).
- Simulated: OpenUniverse FITS (`.fits.gz`) on public S3 `s3://nasa-irsa-simulations/openuniverse2024/roman/preview/RomanWAS/images/simple_model/{band}/{hpix}/Roman_WAS_simple_model_{band}_{hpix}_{sensor}.fits.gz` (e.g. F184, hpix 15297, sensor 11). Split by survey (WAS/TDS), band, HEALPix cell.
- Access: `astroquery.mast.MastMissions` (streams into memory); `fits.open` with anon s3fs for OpenUniverse.

## Stack
roman_datamodels>=1.2.0,<1.4; rad>=1.2.1,<1.3; asdf>=6.0,<7; astropy>=8.0.2,<9; astroquery pinned to a fork: `astroquery@git+https://github.com/snbianco/astroquery.git@2026.3` (MAST beta); boto3>=1.43.0; s3fs>=2026.4.0; pandas>=3.0.3.

## Recipe
1. Gateway: `missions = MastMissions(mission='roman')`
2. Build `fileSetName` with wildcards (`*` for segment/exposure) from program, plan, pass, observation, detector, element.
3. Search: `obs = missions.query_criteria(fileSetName=fileset, select_cols=col_list)` (cols e.g. program, visit_id, optical_element, exposure_type, detector, productLevel, exposure_time, exposure_start_time). Can also filter `program_category` list (CCS, GI, NASA, COM, CAL, ENG).
4. Products: `products = missions.get_product_list(obs[0])`
5. Filter: `missions.filter_products(products, file_suffix='_uncal', filters='F106')` (or astropy Table masks). Columns: dataset, filename, type, file_suffix, size (bytes).
6. Stream ASDF: `af = missions.get_product(filename); dm = rdm.open(af)`; `dm.info()`
7. Stream catalog: `filtered = missions.filter_products(products, file_suffix='_cat')`; `tab = missions.get_product(filtered[0]['filename'])` -> astropy Table; `tab.to_pandas()`
8. OpenUniverse: `fits.open(s3fpath, fsspec_kwargs={'anon': True})`
9. Download (discouraged): `dm.save(path)`, `df.to_parquet(...)`, or `missions.download_file(filename)`.

## Gotchas
- Only the filename is needed to stream; you can skip search if you know it.
- `get_product` on Parquet needs the astroquery beta; on 0.4.12 use `missions.get_cloud_uri_map(filename)` then `requests.get` + `pd.read_parquet(io.BytesIO(...))`. That map yields the real cloud URL per filename.
- Streamed Parquet loses the `roman.meta.*` binary-string metadata (same as the source ASDF's meta); read it with `pyarrow.parquet.read_schema(file).metadata` after download.
- More query constraints slow searches; `get_product_list` on many datasets is slower.
- Catalog (`_cat`) is produced by RomanCal SourceCatalogStep; columns: pixel centroids, ICRS RA/Dec, aperture and PSF fluxes in nJy with uncertainties, morphology, flags. Segmentation map is a companion `*_segm.asdf`.
- Notebook says downloading is "strongly not recommended" (data ~30 PB; users would need >10 TB).

## Browser / JS angle
- The `MastMissions` query is a MAST web service; a JS app can call the same HTTP API (inference: endpoint not shown in the notebook). `get_cloud_uri_map` shows MAST files have resolvable cloud URIs, which is what the explorer would range-read.
- The product naming scheme (fileSetName fields, suffixes) is the key for building file lists/URLs in JS without Python.
- `_cat.parquet` can be read in-browser with a Parquet reader (inference, e.g. hyparquet); the RA/Dec and nJy columns map straight to markers/photometry.
- OpenUniverse FITS on public S3 is gzip-compressed (`.fits.gz`), so no cheap range access (inference).
- Nothing here needs a Python prep step except metadata not exposed by the streaming path.
