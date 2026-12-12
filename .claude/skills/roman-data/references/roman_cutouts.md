# Cutouts with astrocut ASDFCutout

**Source:** `notebooks/roman_cutouts/roman_cutouts.ipynb` — https://github.com/spacetelescope/roman_notebooks/blob/main/notebooks/roman_cutouts/roman_cutouts.ipynb

## Use it for
- How do I cut a small region around an RA/Dec out of an L2 image without loading the whole file?
- How do I make many cutouts (100s) from one or several images?
- What happens at the image edge (partial cutouts)?
- How do I get a cutout's WCS and plot it in sky coordinates?
- How do I get a presigned HTTPS URL for a Roman product?

## Data
- L2 `_cal.asdf` (DN/s), real commissioning: `r0100601001001003001_0001_wfi02_f106`, `r0108403001001001001_0009_wfi06_f129`.
- Obtained as a temporary presigned HTTPS URL from MAST; ASDFCutout takes a path or URI (S3/HTTPS), NOT an open AsdfFile.

## Stack
asdf>=6.0,<7; asdf-astropy>=0.11.0; astrocut>=1.5.0; astropy>=8.0.2,<9; astroquery fork @2026.3; matplotlib>=3.9; numpy>=2.5.4; s3fs>=2026.4.0; roman_datamodels>=1.2.0,<1.4; lz4>=4.4.5; stdatamodels>=6.0.

## Recipe
1. URL: `mm = MastMissions(mission='roman'); dataset = mm.query_criteria(fileSetName=fileset); products = mm.get_unique_product_list(dataset); f = mm.filter_products(products, file_suffix='_cal'); url_map = mm.get_cloud_uri_map(f, full_url=True, include_bucket=False)`
2. Read pixels+WCS: `with rdm.open(asdf_file_uri) as dm: data = deepcopy(dm.data); gwcs = deepcopy(dm.meta.wcs)`
3. WCS facts: `gwcs.input_frame`, `gwcs.output_frame`, `gwcs.bounding_box` (intervals x0=col, x1=row, half-pixel inclusive), `gwcs.footprint()` (4 corners RA/Dec).
4. Convert: `gwcs.pixel_to_world(col, row)`, `gwcs.world_to_pixel(coord)`, `get_center_pixel(gwcs, ra, dec)` (astrocut).
5. Cut: `asdf_cutout = ASDFCutout(asdf_file_uri, coords, cutout_size)`; options `fill_value=0` (default NaN), `lite=True` (default).
6. Results: `.cutouts` (Table of coordinate + `Cutout2D`), `.asdf_cutouts`, `.fits_cutouts`; `cutout.data`, `cutout.wcs`, `.position_original`, `.position_cutout`; iterators `iter_cutouts()`, `iter_asdf_cutouts()`, `iter_fits_cutouts()`.
7. Batch: `ASDFCutout(sources, coords)` with lists of URIs and coordinate strings like `'79.8268 -69.46511'`; non-overlapping pairs are skipped with `DataWarning`.
8. Display: `imshow(img, vmin=0, vmax=5, origin='lower')` (DN/s, this field).

## Gotchas
- URLs are temporary presigned links.
- File access dominates cost (each file opened + ASDF structure read). ~5 s per 100 cutouts on a Nexus Small server.
- Safe interactive budget: lite=True, ~25 px, <=1000 coordinates, <=50 files, <100 M returned pixels; pre-filter files; keep in memory.
- Even cutout_size has no single central pixel; use odd size for exact centring.
- Lite mode = science data + updated WCS only; `lite=False` keeps all arrays/metadata but costs more.
- Cutout from near edge: Cutout2D mode='partial'; outside pixels get fill_value.
- Roman bounding box order is (x0=col, x1=row); GWCS validity limited to bounding box.
- Cutout WCS from a GWCS: astrocut warns "Polynomial distortion is not implemented" for FITS WCS output (notebook suppresses warnings for astropy.wcs). The cutout's WCS is therefore an approximation (inference from the warning).
- Central-pixel sky coordinate differs slightly from requested coordinate (subtlety of pixel-centre definitions).

## Browser / JS angle
- This is the closest Python analogue of what the explorer does: read header, find the block, fetch a sub-rectangle. In JS, a cutout is a Range read of rows (y0..y1) from the data block if blocks are uncompressed/contiguous (inference; chunking/compression not shown).
- `lz4>=4.4.5` in the stack implies ASDF blocks may be LZ4-compressed (inference). If so, ranges need block-level fetch + lz4 decode, not per-pixel Range.
- Data array is row-major (nrows, ncols) = (y, x); pixel (col,row) in GWCS call order.
- Pixel <-> sky in JS needs the GWCS (or a TAN-SIP prep product). Test positions in this notebook (e.g. 79.92345 -69.357647 for wfi02_f106) make good unit-test vectors.
- Bounding box / footprint from `gwcs.footprint()` is a handy per-detector precomputed index for a sky browser (Python prep step).
