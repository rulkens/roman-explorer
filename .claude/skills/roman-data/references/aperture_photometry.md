# aperture_photometry

**Source:** `notebooks/aperture_photometry/aperture_photometry.ipynb` — https://github.com/spacetelescope/roman_notebooks/blob/main/notebooks/aperture_photometry/aperture_photometry.ipynb

**Use it for:**
- How do I measure the flux / AB magnitude of known stars in a Roman L2 image?
- How do I convert `_cal` DN/s to Jy and AB mag (zeropoint, pixel area)?
- How do I apply the pixel area map (PAM) to an L2 image?
- How do I pick isolated stars from the pipeline catalog?
- How do I overlay apertures / annuli on an image cutout?
- How do I get an encircled-energy (aperture) correction?

## Data
- L2 calibrated rate image `r0100601001001003001_0001_wfi02_f106_cal.asdf` (real, commissioning, LMC touchstone field, PID 1006). Units DN/s.
- Pipeline catalog `..._cat.parquet` (same stem, `_cal.asdf` -> `_cat.parquet`). Columns used: `x_centroid`, `y_centroid` (0-indexed pixels), `warning_flags`, `is_extended`, `kron_abmag`, `aper04_flux` (nJy). RA/Dec (deg) also present.
- Access: `MastMissions(mission='roman')` then `missions.get_product(name)`; streamed into memory.
- CRDS `area` reference file (pixel area map) via `crds.getreferences`; Nexus mounts it at `$HOME/crds_cache` (read-only, 5 latest contexts).
- stpsf reference data via `notebook_data_dependencies.install_files(packages=['stpsf'])`.

## Stack
romancal>=1.2.0, romanisim>=0.16.0,<0.17, roman_datamodels>=1.2.0,<1.4, rad>=1.2.1,<1.3, astroquery pinned to a fork `git+https://github.com/snbianco/astroquery.git@2026.3`, pandas>=3.0.3, asdf>=6.0,<7, astropy>=8.0.2,<9, asdf-astropy>=0.11.0, matplotlib>=3.9, gwcs>=1.0.3,<2, s3fs>=2026.4.0, crds>=14.0.6, photutils>=3.0.0,<4, stpsf>=2.3.1. Also imports scipy (cKDTree).

## Recipe
1. Open L2: `dm = rdm.open(af).copy()`; aliases `image=dm.data`, `err=dm.err`, `dq=dm.dq.astype(bool)`, `meta=dm.meta`, `wcs=dm.meta.wcs`.
2. Load catalog; keep `good = cat["warning_flags"] == 0`; stars = `good & ~cat["is_extended"]`.
3. Isolated stars: `tree = cKDTree(xy_all)`; `tree.query_ball_point(star_xy, r=10)`; keep count == 1 (10 px ~ 1.1").
4. Pixel area map: 
   ```python
   crds.getreferences({'ROMAN.META.INSTRUMENT.DETECTOR': meta.instrument.detector,
       'ROMAN.META.INSTRUMENT.NAME': meta.instrument.name,
       'ROMAN.META.EXPOSURE.START_TIME': meta.exposure.start_time.isot},
       observatory='roman', reftypes=['area'])
   pam = rdm.open(path['area']); image *= pam.data; err *= pam.data
   ```
5. Global 2-D background (matches RomanCal):
   ```python
   box_size = round(55 / 0.11)
   Background2D(image, box_size, mask=bad_pixels, filter_size=(3,3),
       sigma_clip=SigmaClip(sigma=3.0, stdfunc="mad_std"),
       bkg_estimator=MedianBackground(), exclude_percentile=50)
   ```
   `bad_pixels = ~isfinite(image) | ~isfinite(err) | (err<=0) | dq`.
6. Apertures radius 0.4" (= `aper04_flux`); local pixel scale = `sqrt(pam.data[iy,ix] * meta.photometry.pixel_area * u.sr -> arcsec^2)`; stars grouped by scale (~0.01%) so one `CircularAperture(positions, r=rad_arcsec/scale)` per group. Annulus 2.4"-2.8" (`CircularAnnulus`, ~22-25 px).
7. `ApertureStats(image, apertures, error=err)` -> `.sum`, `.sum_err`, `.sum_aper_area`. Annulus: `ApertureStats(image, annuli, sigma_clip=SigmaClip(sigma=3.0, maxiters=5), mask=dq).median`.
8. Calibrate: `zpt = meta.photometry.conversion_megajanskys` (+ `_uncertainty`), `pixel_area = meta.photometry.pixel_area` (sr). `flux_jy = DN/s * zpt * 1e6 * pixel_area`.
9. AB mag: `maggies = flux_jy/3631`; NaN where <=0; `abmag = -2.5*np.log10(maggies)`; `abmag_err = 1.0857*flux_err/flux`; zeropoint error added in quadrature separately (`abmag_err_total`).
10. Encircled energy: 
    ```python
    wfi = stpsf.roman.WFI(); wfi.filter = meta.instrument.optical_element
    wfi.detector = f'SCA{meta.instrument.detector[-2:]}'; wfi.detector_position=(2043.5,2043.5)
    ee_func = stpsf.measure_ee(wfi.calc_psf()); corr = 1/ee_func(0.4)
    ```
    NOT applied in notebook (RomanCal doesn't either).
11. Validate vs catalog `aper04_flux` (nJy -> `u.ABmag`); agreement ~0.2 mmag.

## Visualisation
- Image: `ax.imshow(image, origin='lower', vmin=0, vmax=12, cmap='gray_r')` on background-subtracted DN/s (linear, fixed stretch), 512x512 crop via `set_xlim/ylim`, `plt.axis('off')`.
- Overlays: `CircularAperture.plot(color='cornflowerblue', lw=1.5)`, annulus `ls=':'`; only draw apertures in view (+25 px pad) for speed.
- PAM: `imshow(pam.data, origin='lower')` + colorbar.
- Histogram of `kron_abmag` (bins=50, range 16-24, log y, semi-transparent stepfilled + step outlines, x-axis inverted).
- Residual scatter vs mag with binned sigma-clipped medians (`sigma_clipped_stats(sigma=5, maxiters=2)`), `rasterized=True`.

## Gotchas
- `image *= pam.data` and `err *= pam.data` modify in place; PAM must be applied before photometry.
- Pixel scale varies across detector (distortion) so aperture radius in px is not constant.
- Catalog `aper04_flux` unit may be missing; notebook assumes nJy.
- Neighbours in annulus bias local background even for isolated stars; RomanCal uses a segmentation map, this notebook does not.
- Zeropoint error is systematic (do not average down).
- Fixed apertures are inappropriate for extended sources (use Kron/isophotal).
- `exclude_percentile=50` raised from default 10 because many boxes have masked pixels.
- Fork of astroquery pinned; `MastMissions.get_product` is the access path for ASDF/parquet.
- Updated 2026-12-07; no preliminary flag, but `apcorr` CRDS file to be updated with in-flight data.

## Browser / JS angle
- Portable (inference): reading `_cat.parquet` (hyparquet / parquet-wasm), source overlays from `x_centroid`/`y_centroid`, `is_extended`, `warning_flags` filters; magnitude from nJy: `-2.5*log10(f_nJy*1e-9/3631)`; mag-histogram.
- Portable: simple circular-aperture sums on a cutout, `meta.photometry.conversion_megajanskys` * `pixel_area` to Jy (metadata is in the ASDF tree).
- Display recipe to copy: linear `vmin=0, vmax~12 DN/s`, inverted grey (`gray_r`) on background-subtracted data.
- Needs Python prep (inference): `Background2D`, CRDS PAM fetch (CRDS is not S3-readable from the browser path), STPSF encircled energy. Could pre-bake per-detector PAM/EE tables.
- Out of scope: forced photometry validation vs RomanCal, uncertainty propagation tuning.
