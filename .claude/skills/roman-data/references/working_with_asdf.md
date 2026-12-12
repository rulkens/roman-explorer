# Working with ASDF (roman_datamodels, asdf, GWCS, DQ, schema)

**Source:** `notebooks/working_with_asdf/working_with_asdf.ipynb` (+ `schema_helpers.py`) — https://github.com/spacetelescope/roman_notebooks/blob/main/notebooks/working_with_asdf/working_with_asdf.ipynb

## Use it for
- How do I open a Roman ASDF file and see what is in it?
- Which array is the science image, and what are its units?
- How do I decode DQ flags (saturated, bad pixels)?
- How do I convert pixel <-> RA/Dec with the file's WCS?
- How do I read exposure times and other metadata, or look up a field's schema?

## Data
- Example: `r0100601001001003001_0001_wfi02_f106_cal.asdf` (L2) and `..._uncal.asdf` (L1), program 1006 commissioning, streamed from MAST via `MastMissions.get_product`.
- Tree top level: `asdf_library`, `history`, `roman`. Inside `roman`: `data`, `err`, `dq`, `meta` (L2 also variance arrays).
- L1: `data` is a (N, 4096, 4096) ramp cube in DN, includes the 4-px reference border. L2: 4088 x 4088, DN/s, border trimmed. L3 mosaic: MJy/sr.
- err in data units; variance in units squared.

## Stack
romancal>=1.2.0; romanisim>=0.16.0,<0.17; roman_datamodels>=1.2.0,<1.4; crds>=14.0.6; rad>=1.2.1,<1.3; asdf>=6.0,<7; astropy>=8.0.2,<9; asdf-astropy>=0.11.0; gwcs>=1.0.3,<2; matplotlib>=3.9; s3fs>=2026.4.0.

## Recipe
1. Open: `af = missions.get_product("..._cal.asdf"); f = rdm.open(af)`; `f.info(max_rows=30)`. Lazy: arrays read on first access.
2. Primary array: `f.get_primary_array_name()` -> "data"; `f.data.shape`, `np.asarray(f.data)`.
3. Plot: `norm = simple_norm(cutout, stretch='linear', percent=99)`; `ax.imshow(cutout, norm=norm, origin='lower')`.
4. DQ: `from roman_datamodels.dqflags import pixel as dqflags`; `np.unique(f.dq)`; `np.count_nonzero(dq & flag_value)`; `dqflags(2**position).name`. Bitmask, flag values 2, 4, 8, 16...
5. Metadata: `f.meta` (dot, DNode) or `f['meta']`; `f.meta.photometry` (DN/s -> MJy/sr conversion); `f.meta.instrument`; `f.meta.exposure.start_time` is `astropy.time.Time` (UTC; `.mjd`, `.tai`).
6. Schema: `asdf.schema.load_schema(f.schema_uri, resolve_references=True)`; `f.schema_info('description', path='roman.meta.instrument.detector')`; `archive_catalog` key shows MAST DB mapping; `get_field_schema(f, "meta.instrument.detector")` helper.
7. WCS: `gwcs = f.meta.wcs`; `gwcs(2043.5, 2043.5)` -> (ra, dec); inverse `gwcs.world_to_pixel(SkyCoord(79.97, -69.40, unit='deg'))`.
8. Plain asdf: `g = asdf.open(path)` or `af.copy()`; `g['roman']['data'][:, 1000, 1000]` (ramp of one pixel); `g.tree['history']`.

## Gotchas
- WCS pixels are 0-indexed (first pixel centre = (0,0)); the formal WFI science frame is 1-indexed FITS-style. "All archived L1-4 products use the 0-indexed system." Detector centre is (2043.5, 2043.5).
- GWCS input order is (x, y), not numpy (y, x).
- Arrays are lazy `NDArrayType`, not `Quantity`; units are not attached.
- Primary array name may differ for reference files; check it.
- `DNode` lives in private `_stnode`; don't import it. `asdf` bracket access only; dots only on datamodels.
- DQ: use flag value, not bit position.
- Times are UTC unless schema says otherwise.
- `missions.get_product` already returns an opened AsdfFile; copy rather than reopen.

## Browser / JS angle
- Layout facts for a JS reader: YAML tree header then binary blocks; science image under `roman.data`, 2-D, y-up with origin lower in plots (`origin='lower'`), row-major (y, x) (inference from numpy semantics).
- Lazy block reading in Python corresponds to Range requests in JS: read header, parse YAML, then fetch only the needed block (inference).
- Arrays may be compressed (cutouts notebook mentions `lz4`); a JS reader needs an lz4 decoder (see roman_cutouts).
- WCS is GWCS, a serialised transform pipeline in the YAML, not a FITS header. Porting to JS means implementing the transforms (distortion, tangent projection, rotation) from the tree, or precomputing an affine/TAN approximation in a Python prep step (inference). Check ASDF tags in `meta.wcs`; the notebook does not show them.
- `meta.photometry` holds the DN/s -> MJy/sr factor, needed to compare L2 with L3 brightness.
- DQ decoding ports trivially (bitwise AND).
