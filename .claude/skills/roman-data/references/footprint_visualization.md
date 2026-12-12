# Survey footprints and exposure-time maps (APT sim.ecsv, healsparse)

**Source:** `notebooks/footprint_visualization/footprint_visualization.ipynb` (+ `footprint_utils.py`, `aux_data/`) — https://github.com/spacetelescope/roman_notebooks/blob/main/notebooks/footprint_visualization/footprint_visualization.ipynb

## Use it for
- Will Roman observe my source / RA,Dec, and for how long (per survey, per filter)?
- Where on the sky do the Core Community Surveys (HLWAS, HLTDS, GBTDS, GPS) point?
- How do I turn an APT program into a sky footprint / exposure-time map?
- How do I draw the 18-detector WFI footprint at a given RA/Dec/PA?
- How do I plot sky maps in Mollweide / McBryde projections?

## Data
- Pre-generated expected exposure-time maps (seconds, end of primary mission), HEALPix NEST, healsparse `.hsp`: `aux_data/map_<SURVEY>_<BAND>.hsp` (surveys: GBTDS, GPS, HLTDS-{deep,wide,deep+wide}, HLWAS-{all,deep,medium,wide,ultradeep,deep+ultradeep}; bands F062..F213, GRISM, PRISM). Whole aux_data is ~199 MB; each map is hundreds of KB to MB.
- Survey definitions: `aux_data/roman_{hlwas,hltds,gbtds,gps}.sim.ecsv` (APT "simulator input"): per exposure RA, DEC, PA of `WFI_CEN`, BANDPASS, EXPOSURE_TIME, DURATION (exposure + slew/overheads), MA_TABLE_NUMBER, PLAN, PASS, SEGMENT.
- `aux_data/gaia_stellar_density_asinh_scaled_C_nside_128.fits` (stellar density backdrop).
- Simulated/planned, not observed data. Roll angle in some maps may not match on-orbit.

## Stack
astropy>=8.0.2,<9; matplotlib>=3.9; numpy>=2.5.4; pandas>=3.0.3; pysiaf>=0.25.0; healpy>=1.19.1; hpgeom>=1.5.4; skyproj>=2.2; healsparse>=1.12.2; dask[complete]; jupyterlab>=4.0; ipympl>=0.10.0. (notebook also imports nest_asyncio2)

## Recipe
1. Pick map: `map_uri = get_survey_maps_uri('HLWAS', 'F158', tier='ALL')` (tier only for HLWAS/HLTDS: ALL, DEEP, WIDE, MEDIUM, ULTRA-DEEP).
2. Open: `my_map = hsp.HealSparseMap.read(map_uri)`; `my_map.nside_coverage`, `my_map.coverage_map`, `my_map.nside_sparse`.
3. Probe: `my_map.get_values_pos(ra_deg, dec_deg)` (vectorised); observed if value > 0 (unobserved = `hp.UNSEEN` = -1.6375e+30).
4. Plot: `sp = skyproj.McBrydeSkyproj(ax=ax); sp.draw_hspmap(my_map, label=...)`; `hp.mollview(my_map.coverage_map, nest=True)`.
5. To dense: `my_map.generate_healpix_map(nside=4096)` (NEST default, mean reduction).
6. Build from APT: `sim_table = astropy.table.Table.read('./aux_data/roman_hlwas.sim.ecsv')`; per exposure `build_single_exp_map_cen(ra, dec, pa, exp_time, nside_cov=32, nside_sparse=4096)`; combine with `hsp.sum_union([...])`.
7. Inside utils: `pysiaf.Siaf('Roman')`, apertures `WFI01_FULL..WFI18_FULL`, `attitude(V2Ref, V3Ref, ra, dec, pa)`, `sensor.set_attitude_matrix(att)`, `sensor.corners('sky')`, `hpg.query_polygon(nside, ra_corners, dec_corners, inclusive=True)`.
8. Parallel: `dask.distributed.Client`, `client.map(partial(build_single_exp_map_cen, ...), ...)`, batches (`niter`); `map_f158.write(path, clobber=True)` (~45 MB at defaults).
9. Export APT sim file (APT >= 2026.2): `apt -export -nogui sim my_apt_file.apt -nogui -output DIR`.

## Gotchas
- `nside_sparse` > 8192 -> huge memory when densified. nside 4096 ~ 0.86 arcmin pixels (inference from 12*nside^2 scheme; notebook prints it via `hp.nside2resol`).
- Footprint rasterised with `inclusive=True` polygons: edges slightly overestimated; chip gaps are filled at coarse nside (inference).
- DURATION != EXPOSURE_TIME; use EXPOSURE_TIME for the depth map.
- Notebook caps at 6000 exposures (`nmax`) for the demo; increase `niter` for memory trouble.
- healsparse maps are NEST ordered, float64 here.
- In-notebook `aux_data` path is relative; map files live in the repo, not in S3 (location not shown).

## Browser / JS angle
- `.hsp` is FITS-based sparse HEALPix; porting to JS means reading FITS tables (coverage index + sparse pixel values) and implementing NEST ang2pix. Cheaper: a Python prep step converts each map to a compact PNG/Uint8 HEALPix tile pyramid or a plain Float32 array for the browser (inference). Also gives a ready layer for a "survey coverage" overlay.
- Per-exposure footprint (18 SCA quads) needs pysiaf aperture corners in V2/V3 plus attitude rotation; port the SIAF corner table (one-time Python export) and the rotation matrix to TS (inference). Python prep step gives you per-exposure corner RA/Dec directly from `.sim.ecsv`.
- .sim.ecsv is ASCII ECSV (YAML header + table); a JS CSV parser plus header-skip would read it.
- Map pixel probe = healpix NEST ang2pix at nside_sparse, then lookup through coverage_map (index at nside_coverage).
