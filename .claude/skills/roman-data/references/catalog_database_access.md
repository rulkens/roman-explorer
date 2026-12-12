# Catalog database access (astroquery Catalogs, ADQL/TAP)

**Source:** `notebooks/catalog_database_access/catalog_database_access.ipynb` — https://github.com/spacetelescope/roman_notebooks/blob/main/notebooks/catalog_database_access/catalog_database_access.ipynb

## Use it for
- How do I cone-search a Roman catalog at MAST with filters?
- How do I do server-side cuts (colour, magnitude, star/galaxy) with ADQL?
- What is the TAP endpoint and how do I browse schema?
- How do I query a catalog across many sources without loading the table into memory?

## Data
- Roman L4 catalogs at MAST (multiband photometric, spectral, microlensing, PIT catalogs); NOT yet queryable. First Roman catalog release anticipated 2027. The notebook uses stand-ins: PanSTARRS DR2 `mean_object` (collection `ps1_dr2`) and Gaia DR3 `gaia_source` (collection `gaiadr3`).
- TAP service: `https://mast.stsci.edu/vo-tap/api/v0.1/mast_catalogs/` (all MAST TAP services listed at `https://mast.stsci.edu/vo-tap/`). Catalog schema browser at `https://mast.stsci.edu/schema_browser/` (also launchable from Nexus JupyterLab).
- Per-image file catalogs (`_cat.parquet`) are covered in data_discovery_and_access, not here.

## Stack
astropy>=8.0.2,<9; astroquery fork `git+https://github.com/snbianco/astroquery.git@2026.3`; pyvo>=1.8.1; matplotlib>=3.9. (numpy imported.)

## Recipe
1. astroquery cone + column filters:
   `Catalogs.query_criteria(collection="ps1_dr2", catalog="mean_object", coordinates=c0, radius=1.5*u.arcmin, select_cols=[...], gmeanpsfmag=">-999", ...)`
   (extra kwarg `limit=20000` raises the row cap; Gaia example: `collection="gaiadr3", catalog="gaia_source", bp_rp=">1.2", classprob_dsc_combmod_star=">0.9"`).
2. Post-process in astropy Table: star cut `(imeanpsfmag - imeankronmag) <= 0.05`, colour `g-y < 0.8`, `imeanpsfmag < 18`.
3. TAP: `tap_service = vo.dal.TAPService("https://mast.stsci.edu/vo-tap/api/v0.1/mast_catalogs/")`; `tap_service.describe()` shows limits.
4. ADQL: `SELECT ... FROM mean_object WHERE CONTAINS(POINT('ICRS', ramean, decmean), CIRCLE('ICRS', ra_deg, dec_deg, radius_deg))=1 AND ...`
5. Run: `job = tap_service.run_async(adql_query); results_tap = job.to_table()`.
6. Verify both agree: sort by `objid`, `np.array_equal`.
7. Plot: CMD with inverted y axis; RA axis inverted for sky plots; `hexbin(..., bins="log")` for dense samples.

## Gotchas
- Roman data not in these databases yet; code is a template.
- ADQL cone radius must be degrees; astroquery takes a Quantity.
- Missing magnitudes are -999 in PanSTARRS; filter them.
- TAP column names are case-insensitive.
- Result sets are capped (see `tap_service.describe()`; astroquery default limit overridden with `limit=`).
- Do cuts server-side for large selections; loading full tables is infeasible.

## Browser / JS angle
- TAP is plain HTTP (IVOA TAP: POST ADQL to `/sync` or `/async`, results as VOTable/CSV; standard protocol, not shown in the notebook, so verify CORS on mast.stsci.edu before relying on it from the browser — inference).
- ADQL strings port trivially to TS; a JS front end could build the CONTAINS/CIRCLE query for a viewport cone and render the returned ra/dec rows as markers.
- No Python prep needed if CORS permits; otherwise a thin proxy. For Roman: wait for release (2027); today's catalogs come from per-image `_cat.parquet`.
