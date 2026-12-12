# pandeia — Pandeia exposure time calculator engine for Roman WFI imaging

- **Source:** `notebooks/pandeia/pandeia.ipynb` (+ `rbt.py`, `refdata/` with `std_spectrum_wavelengths.txt`, `thermal_curve_roman_rryan_v1.0.csv`)
  https://github.com/spacetelescope/roman_notebooks/blob/main/notebooks/pandeia/pandeia.ipynb

## Use it for
- "What S/N do I get for a 25 AB mag point source in F129 with 3 exposures?"
- "What limiting magnitude gives S/N 5 in 10 exposures? How many exposures for S/N 20 at mag 26.84?"
- "Will a bright star (e.g. NGC2506-G31 on WFI11) saturate, and how many resultants avoid it?"
- "Change the SED (Phoenix `a0v`, `g2v`) / sky background (HLWAS, HLTDS, GBTDS) / use a custom background."
- "Re-run a calculation downloaded from the web ETC (`input.json`)."

## Data
- Input/Output: a nested Python dict (`calc`) in, a `report` dict out (`report['scalar']['sn']`, `['scalar']['sat_nresultants']`, `['scalar']['total_exposure_time']`, `report['warnings']`, `result['web_report']`).
- Reference data (`ndd.install_files(packages=['synphot','pandeia_data','pandeia_psf'])`): `pandeia_refdata` (pandeia_data-2026.1-roman), `PSF_DIR` (pandeia_psfs-2026.1-roman), `PYSYN_CDBS` (synphot atlases); all under `${HOME}/refdata/`.
- Optional: web ETC tar (`input.json`, `backgrounds.fits` with columns `wavelength`, `background`).

## Stack (requirements.txt)
`pandeia.engine==2026.1` (exact), `scipy>=1.17.1`, `numpy>=2.5.4`, `pandas>=3.0.3`, `healpy>=1.19.1`, `requests>=2.32.5`, `matplotlib>=3.9`; astropy used (`astropy.io.fits`). `rbt.py` is a local helper (Roman Background Tool).

## Recipe
1. `from pandeia.engine.calc_utils import build_default_calc; from pandeia.engine.perform_calculation import perform_calculation`
2. `calc = build_default_calc('roman', 'wfi', 'imaging')` (default: one point source, SCA01, F158, MA table `im_135_8`, no truncation, 1 exposure).
3. Configure:
   `calc['configuration']['instrument']['filter'] = 'f129'`  (lower case only)
   `calc['configuration']['instrument']['detector'] = 'wfi11'`
   `calc['configuration']['detector']['nexp'] = 3`; `['nresultants'] = 6` (`-1` = no truncation); `['ma_table_name'] = 'im_135_8'`
4. Source: `calc['scene'][0]['spectrum']['normalization']['norm_flux'] = 25`, `['norm_fluxunit'] = 'abmag'`, `['norm_waveunit'] = 'um'`;
   SED: `['sed']['sed_type'] = 'phoenix'`, `['sed']['key'] = 'a0v'`;
   Vega-mag in a band: `['normalization']['type']='photsys'`, `['norm_fluxunit']='vegamag'`, `['bandpass']='2mass,ks'`.
5. `report = perform_calculation(calc); sn = report['scalar']['sn']`.
6. Invert: loop magnitudes 18-30 and `interp1d(computed_snrs, mag_range)` for limiting mag; `minimize_scalar(_nexp2sn_, bounds=(1,1000), method='bounded')` for number of exposures (MA table `c2a_img_hlwas` truncated to 6 resultants in that example); add 1 exposure if S/N falls short.
7. Saturation: `report['warnings'].get('partial_saturated')` / `'full_saturated'`; loop `nresultants` down until clear.
8. Background: `calc['background'] = 'hltds'; calc['background_level'] = 'medium'`. Canned: `hlwas-medium_field1` (default), `hlwas-medium_field2`, `hlwas-wide_field1..4`, `hltds`, `gbtds_mid_5stripe`; levels `low|medium|high` (hltds only `medium`).
9. Custom background: `calc['background'] = [wave_array, flux_array]` (level ignored); from RBT: `bg = rbt.background(ra, dec, wavelength_um, thresh=1.5)`, `bg.bkg_data['calendar']`, `['wave_array']`, `['total_bg'][day]`, `bg.write_background(thisday=..., background_file=...)`. RBT day 0 = Jan 1, 366-day year.
10. Web ETC import: `calc = json.load(open('input.json'))`.

## Gotchas
- Best for scenes covering ~5% of one WFI detector; larger fields -> STIPS.
- Filter names must be lower-case in Pandeia (`'f129'`).
- Engine cannot place a source at a specific sky position/date; only canned or custom backgrounds.
- Harmless warnings: synphot "spectrum is extrapolated"; `np.log(abs(val)) < -1*precision` (JWST float test).
- `norm_waveunit` must be set when `norm_fluxunit='abmag'` in the helper examples.
- Pinned engine 2026.1 must match refdata/PSF 2026.1.

## Browser / JS angle
- Python-only, offline. Not useful in-browser.
- (Inference) Of interest: the canned-background names and the `im_*` MA-table naming (see rist.md) if explorer ever labels survey fields; the ETC is relevant only to planning, not to reading ASDF.
