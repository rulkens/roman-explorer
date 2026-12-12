# RBVT: Roman Background Visualization Tool (zodi + ISM + thermal vs day of year)

**Source:** `notebooks/background_visualization_tool/RBVT.ipynb` (+ `rbt.py`, `rbvt.py`, `refdata/`) — https://github.com/spacetelescope/roman_notebooks/blob/main/notebooks/background_visualization_tool/RBVT.ipynb

## Use it for
- How bright is the sky background at (RA, Dec) and wavelength, and how does it change through the year?
- Which calendar days are within X of the minimum background ("bathtub")?
- How do zodiacal light, Galactic ISM emission and telescope thermal emission compare at a position?
- When should I schedule a faint-source WFI exposure?

## Data
- Pre-computed sky background cache hosted at STScI: `https://archive.stsci.edu/missions/roman/simulations/straylight/sl_cache/` (cache_version R2025.9, from Pandeia; HEALPix nside 128, RING ordering; per-pixel `.bin` files). Read straight over HTTPS (`urllib.request.urlopen`), no local caching. Config in repo `refdata_dependencies.yaml`.
- Local refdata: `std_spectrum_wavelengths.txt` (1 column wavelength grid), `thermal_curve_roman_rryan_v1.0.csv` (wavelength, thermal background; R. Ryan 2020).
- Predicted/simulated model, not observed data. Output units not stated in the notebook (unclear).

## Stack
numpy>=2.5.4; pandas>=3.0.3; bokeh>=3.9.0; scipy>=1.17.1; xarray>=2026.4.0; healpy>=1.19.1; requests>=2.32.5; PyYAML>=6.0. (Needs the repo's `shared/notebook_data_dependencies.py` helper `get_remote_data`.)

## Recipe
1. Env: `os.environ['BOKEH_ALLOW_WS_ORIGIN'] = '*'`; local Jupyter on a non-8888 port needs `NOTEBOOK_URL`.
2. Validate refdata: `from rbt import validate_reference_data; validate_reference_data()`.
3. Launch: `output_notebook(); app = Application(FunctionHandler(plot_rbt)); show(app)`.
4. File lookup: `idx = healpy.pixelfunc.ang2pix(128, ra, dec, nest=False, lonlat=True); s = str(idx).zfill(6); path = f"{s[0:4]}/sl_pix_{s}.bin"`.
5. Parse bin (`np.frombuffer`): header record `{pix_ra f8, pix_dec f8, upos{x,y,z} f8, nonzodi_bg f8[nwave], iday_index i4[366]}`, then repeated records `{zodi_bg f8[nwave], stray_light_bg f8[nwave]}` (stray light unused, often -1). `nwave` = rows in `std_spectrum_wavelengths.txt`.
6. `iday_index`: 366 entries, -1 = day not observable (Sun-angle constraint baked in), else index into the packed zodi records. `calendar = np.where(date_map >= 0)[0]`.
7. Resample onto the thermal wavelength grid (`interp1d`), smooth the 0.4-0.5 micron cutoff (NIRCam-based modification), then `total = nonzodi + thermal + zodi`.
8. Bathtub: `background(ra, dec, wavelength, thresh=1.1)`; days with total below thresh x minimum are "good".
9. Bokeh UI: total vs day plot, optional component lines (zodi orange, thermal red, ISM+CIB blue), spectrum plot with violin; filter presets e.g. Prism 1.25, Grism 1.42 um centre.

## Gotchas
- Needs a Bokeh server inside Jupyter; no standalone script.
- Gaps (non-observable days) are drawn dashed; handled with NaN insertion.
- Stray-light array is a placeholder for Roman.
- RA/Dec parse handles text inputs (decimal degrees).
- Cache version must match the notebook release.

## Browser / JS angle
- The whole model is a static binary file keyed by HEALPix id, so it ports to the browser: compute RING ang2pix(nside=128) in TS, fetch one `.bin`, parse with `DataView` little-endian (assumed; numpy default on x86) using the record layout above. A Range request is also possible (header record first, then packed days) but each file is probably small (inference).
- Open question: does archive.stsci.edu send CORS headers for these files? Not shown; test before relying on it, else mirror to your own S3/CDN.
- Needs the two refdata text files (wavelength grid, thermal CSV) bundled; interpolation is linear (`interp1d`).
- Great fit for a "background at this pointing" panel; no Python prep needed except copying the refdata.
