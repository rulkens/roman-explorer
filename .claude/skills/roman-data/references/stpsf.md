# stpsf — STPSF (formerly WebbPSF) Roman WFI PSF simulator

- **Source:** `notebooks/stpsf/stpsf.ipynb` (+ `notebook_data_dependencies.py`)
  https://github.com/spacetelescope/roman_notebooks/blob/main/notebooks/stpsf/stpsf.ipynb

## Use it for
- "Generate a WFI PSF for a given filter/detector/position (monochromatic or polychromatic)?"
- "What is the PSF FWHM / encircled energy / radial profile?"
- "Make a grid of PSFs across a detector and evaluate the PSF at any pixel?"
- "What optical elements exist (filters, PRISM, GRISM0/GRISM1)?"
- "What do OVERSAMP / DET_SAMP / OVERDIST / DET_DIST extensions mean?"

## Data
- Needs the STPSF data package: `ndd.install_files(packages=['stpsf','synphot']); ndd.setup_env(result)`; env var `STPSF_PATH` (`${HOME}/refdata/stpsf-data`, data v2.3.1, from the manifest `refdata_dependencies.yaml`), plus `PYSYN_CDBS`.
- Output: `astropy.io.fits.HDUList` with 4 extensions: `OVERSAMP` (default oversample 4), `DET_SAMP` (native pixels), `OVERDIST`, `DET_DIST` (distortion applied). Save with `.writeto('x.fits', overwrite=True)`.

## Stack (requirements.txt)
`stpsf>=2.3.1`, `stsynphot>=1.5.1`, `astropy>=8.0.2,<9`, `numpy>=2.5.4`, `matplotlib>=3.9`; `photutils` (GriddedPSFModel) comes with stpsf.

## Recipe
1. `wfi = stpsf.roman.WFI()`; `wfi.filter_list` lists optical elements.
2. Quick PSF: `psf = wfi.calc_psf(display=True, nlambda=1)` (default F062, evaluated at the mean of the band min/max, 0.6225 um).
3. Monochromatic: `wfi.calc_psf(monochromatic=1.2e-6)`  (wavelength in **metres**); pivot via `stpsf.roman.WFI()._get_synphot_bandpass('F062').pivot().to(u.meter).value`.
4. Custom: `wfi.filter='GRISM1'; wfi.detector='WFI14'; wfi.detector_position=(1024, 1024)`.
5. Spectrum: `src = stpsf.specFromSpectralType('G0V', catalog='phoenix')`; `wfi.calc_psf(source=src, nlambda=10)`; `stpsf.display_profiles(poly_psf)` (profile, FWHM, EE).
6. Show: `stpsf.display_psf(psf, ext='OVERSAMP')`.
7. Grid: `wfi.detector='WFI07'; wfi.filter='F158'; grid = wfi.psf_grid(num_psfs=9, all_detectors=False)`; `grid.plot_grid()`, `grid.plot_grid(deltas=True)`; evaluate: `grid.evaluate(x=x, y=y, flux=1, x_0=x0, y_0=y0)`.

## Gotchas
- Grism/prism PSF calc is very slow (cell commented out in notebook).
- `calc_psf` wavelengths in metres; `nlambda` is the number of wavelength bins for polychromatic.
- `rcParams['image.interpolation']='nearest'` to avoid smoothed pixels.
- Includes field-dependent aberrations across the focal plane; Coronagraph module is experimental.
- Formerly WebbPSF (rename).

## Browser / JS angle
- Python-only, offline (heavy data package). (Inference) For an imaging explorer, a PSF is only needed for deconvolution/photometry features; roman-explorer would more likely fetch precomputed PSF stamps than run STPSF. See `psf_reffile` section in crds_reference_files.md for the pipeline-side PSF.
