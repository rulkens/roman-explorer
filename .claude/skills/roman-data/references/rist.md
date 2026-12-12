# rist — Roman Interactive Sensitivity Tool (S/N vs filter, precomputed Pandeia grid)

- **Source:** `notebooks/rist/rist.ipynb` (+ `plot_rist.py`, `grid_wfi.pkl`)
  https://github.com/spacetelescope/roman_notebooks/blob/main/notebooks/rist/rist.ipynb

## Use it for
- "Quickly estimate WFI S/N per filter for a point source of magnitude X?"
- "Compare MA tables / backgrounds without running Pandeia?"
- "Which filters saturate for a bright source?"
- "How is the precomputed Pandeia grid stored (pickle of xarray, interpolated with scipy)?"

## Data
- `grid_wfi.pkl`: pandas pickle holding a list of xarray `DataArray`s (one per MA table + background + magnitude system + SED combination; `coords['filters']` holds the 8 filters, `attrs['central_wvl']` the central wavelength of each). Looked up by name `ma_table + '_' + background + '_' + mag_system + '_' + sed_type`.
- Grid built with Pandeia engine 2026.1, refdata 2026.1, PSF 2026.1; regenerated when Pandeia refdata change.
- No CRDS / no reference downloads needed.

## Stack (requirements.txt)
`numpy>=2.5.4`, `pandas>=3.0.3`, `bokeh>=3.9.0`, `xarray>=2026.4.0`, `scipy>=1.17.1`. Uses env var `BOKEH_ALLOW_WS_ORIGIN='*'` (set in notebook for local runs).

## Recipe
1. `os.environ['BOKEH_ALLOW_WS_ORIGIN'] = '*'` (if unset).
2. `from plot_rist import plot_rist` : importing runs the widget in the notebook cell.
3. Pick magnitude slider (default 20, step 0.1), background, MA table (default `im_120_8`), SED, magnitude system; hover the Bokeh plot for S/N.
4. Internally: `pd.read_pickle('grid_wfi.pkl')`, `result.interp(magnitude=...)`, Bokeh `Sunset[8]` colours for the 8 filters; x-axis "Wavelength [micron]" = filter central wavelength.

## Gotchas
- Point source only; WFI01 only; spectroscopy not supported; MA-table truncation removed since R2025.9.
- Background level fixed to `medium`. Backgrounds: HLWAS/HLTDS/GBTDS canned (see pandeia.md).
- MA table naming `<mode>_<exp time s>_<n resultants>`, `_s` suffix = sparse fields only (e.g. `im_60_6_s`, `im_120_8`).
- Saturated points are set to S/N 0 and drawn as triangles; Pandeia cannot compute S/N for saturated sources.
- Acronyms: IM imaging, HLWAS high-latitude wide-area survey, HLTDS high-latitude time-domain survey, GBTDS Galactic bulge time-domain survey.
- Final numbers should come from the web Roman WFI ETC before using in APT proposals.

## Browser / JS angle
- Python-only (Bokeh server in Jupyter); not reusable in the browser as-is.
- (Inference) The 8 filters are F062 F087 F106 F129 F146 F158 F184 F213 (listed in synphot.md); the notebook itself does not list wavelengths, read them from PHOTOM or synphot.
