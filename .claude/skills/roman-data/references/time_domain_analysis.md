# time_domain_analysis

**Source:** `notebooks/time_domain_analysis/time_domain_analysis.ipynb` — https://github.com/spacetelescope/roman_notebooks/blob/main/notebooks/time_domain_analysis/time_domain_analysis.ipynb

**Use it for:**
- How do I build a light curve (aperture + PSF photometry) from a time series of cutouts?
- How do I do forced PSF photometry with an STPSF grid plus a local background plane?
- How do I do a simple template (difference-image) subtraction and measure the transient?
- How do I compare measured photometry to an `sncosmo` SN Ia model and fit peak time t0?
- How do I animate cutouts alongside a light curve (GIF)?
- How do I read a bare ASDF cutout that is not a full Roman datamodel file?

## Data
- Simulated, not real. Cutout ASDFs `roman_sn1a_<MJD>_<filter>.asdf` written by the companion `time_domain_simulations` notebook (romanisim injection of a SN Ia, source at detector (2000,2000), 400x400-px cutouts, source expected near cutout (150,150)). Image array at `af['roman']['data']`.
- Fallback: if no files, `create_demo_cutouts()` writes synthetic Gaussian-PSF demo ASDFs with the same layout (`asdf.AsdfFile({'roman': {'data': image.astype(np.float32)}})`).
- Cutouts carry no reliable physical unit in metadata ("simulated L2 image units"); no WCS used.
- Local files only (no MAST / S3 access in this notebook). stpsf ref data via `ndd.install_files(packages=['stpsf'])`.
- Outputs: ECSV photometry tables, `sn1a_lightcurve.gif`.

## Stack
roman_datamodels>=1.2.0,<1.4, rad>=1.2.1,<1.3, asdf>=6.0,<7, astropy>=8.0.2,<9, asdf-astropy>=0.11.0, gwcs>=1.0.3,<2, numpy>=2.5.4, matplotlib>=3.9, pillow>=11.0, sncosmo>=2.12.1, photutils>=3.0.0,<4, stpsf>=2.3.1.

## Recipe
1. Discover files by regex `roman_sn1a_(\d+)_([a-z0-9]+)\.asdf$`; sort by (filter, MJD); `asdf.open(path)['roman']['data']`.
2. Refine source position: flux-weighted centroid in a 21x21 box (`weights = clip(stamp - nanmedian, 0)`); detector position = cutout position + offset (1850,1850).
3. Aperture photometry, r=3 px, sky annulus 8-15 px, 3-sigma clipped:
   ```python
   ApertureStats(image, CircularAperture(pos, r=3.0))
   ApertureStats(image, CircularAnnulus(pos, r_in=8, r_out=15), sigma_clip=SigmaClip(sigma=3.0, maxiters=5))
   net = src.sum - sky.median * aperture.area; err = sqrt(area) * sky.std
   ```
4. Aperture correction from STPSF EE: `wfi = stpsf.roman.WFI(); wfi.filter=...; wfi.detector='SCA01'; wfi.detector_position=...; psf = wfi.calc_psf(display=False, nlambda=1); ee = stpsf.measure_ee(psf); corr = 1/ee(radius_arcsec)` (pixel scale 0.11").
5. PSF photometry: `psf_grid = wfi.psf_grid(num_psfs=9, all_detectors=False)`; `psf_grid.evaluate(x=, y=, flux=1.0, x_0=, y_0=)`; linear least squares (`np.linalg.lstsq`) of `F*P + B0 + Bx*(x-x0) + By*(y-y0)` over a 31x31 stamp (`background_model='plane'` or `'constant'`).
6. S/N, aperture-vs-PSF comparison, normalised light curves.
7. sncosmo truth: `sncosmo.Model(source='salt3-nir')`, `.set(z=1.2, t0=..., x1=1, c=1)`, `.set_source_peakmag(20, 'f158', 'ab')`, `.bandmag(filter.lower(), 'ab', mjds)`; maggies = `10**(-0.4*mag)`.
8. Linear fit `measured = scale*model + offset` (weighted, `fit_scaled_sncosmo_model`); convert back to model-calibrated AB (and Vega if available) mags.
9. Difference imaging: template = epoch with minimum model flux; `difference_image = image - template_image`, re-measure both methods.
10. Host/background diagnostics (correlations of residual vs local background); grid scan of t0 on normalised curve.
11. Multi-filter loop (per-filter cached PSF grid / aperture correction); write ECSV.
12. Animation: `animation.FuncAnimation(..., interval=350)`, `writer=animation.PillowWriter(fps=4)`; frames can come from the simulation GIF via `PIL.ImageSequence`.

## Visualisation
- Cutout: `simple_norm(img, 'asinh', percent=99.5)`, `cmap='afmhot'`, `origin='lower'`, red `CircularAperture(r=3).plot(color='red', lw=2)`.
- PSF fit panels: data and model share vmin/vmax with `afmhot`; residual uses `cmap='RdBu_r'` with `TwoSlopeNorm(vcenter=0, vmin=-lim, vmax=lim)`.
- Light curves: `errorbar` for aperture vs PSF with scaled sncosmo model overlay and residual panel; normalised-by-peak comparison.
- Animation: left panel image (`asinh`, vmin=0.5, vmax=3, `afmhot`) with ticks hidden, right panel light curve advancing; saved as GIF at 4 fps.

## Gotchas
- Simulated data only; the notebook cannot be pointed at real L2/L3 files without rewriting the loader (no `rdm.open`, no DN/s unit, no WCS).
- Source position hard-wired to (150,150) cutout / (2000,2000) detector; detector name 'SCA01'.
- Fluxes are instrument image units; magnitudes only via sncosmo-fit calibration (notebook says calibrated metadata could extend this).
- Template subtraction is naive (no PSF matching, no registration); template chosen as faintest model epoch.
- Aperture uncertainty is sky-scatter-only, a "compact diagnostic" rather than a real error.
- PSF fit uses unweighted least squares; fit stamp is full of host light.
- `sncosmo` may fall back to a Gaussian demo light curve on exceptions (silent `except Exception`).
- Matplotlib GIF writing needs Pillow.
- Updated 2026-07-15 (older than the other notebooks in this set).

## Browser / JS angle
- Portable (inference): per-epoch cutout strip / blink viewer, asinh + `afmhot` colour map, red aperture marker, light-curve plot with epoch cursor, difference-image toggle (`image - template`), GIF-like animation as canvas frames.
- Simple circular-aperture sum with annulus median is easy to do in JS on a cutout; PSF fit needs a PSF stamp (precompute server-side).
- Needs Python prep (inference): STPSF PSF grids/EE, sncosmo model fitting, anything simulation-side (romanisim).
- Out of scope for an imaging explorer: SN model fitting, t0 scans, host diagnostics. Relevant only if a "transient light curve" feature is added; real multi-epoch data would come from L2 `_cal` or L3 products, not these sim cutouts.
