# grism_spectral_extraction

**Source:** `notebooks/grism_spectral_extraction/grism_spectral_extraction.ipynb` — https://github.com/spacetelescope/roman_notebooks/blob/main/notebooks/grism_spectral_extraction/grism_spectral_extraction.ipynb

**Use it for:**
- How do I show a grism (slitless) image next to its direct image with source overlays?
- How do I cut out the 2-D spectrum of one source and put a wavelength axis on it?
- How do I extract a 1-D spectrum (box or Horne optimal) from a Roman grism `_cal` image?
- How do I read Roman ASDF straight from the public S3 bucket with anonymous access?
- How do I stretch grism images for display (median +/- n sigma)?

## Data
- Simulated (Wang et al. 2022 HLSS grism simulation, 4 sq. deg, 0<z<3), one detector (WFI01), L2-style ASDF:
  - direct: `r0007601002004013001_0001_wfi01_f158_cal.asdf`
  - grism: `r0007601002004013002_0001_wfi01_grism_cal.asdf` (`.data`, `.err`)
  - catalog (FITS): `r0007601002004013001_0001_catalog.fits`, HDU 1.
- Location: `s3://stpubdata/roman/nexus/soc_simulations/tutorial_data/roman-2026.2/`
- Access (no MAST):
  ```python
  fs = s3fs.S3FileSystem(anon=True)
  direct_asdf = rdm.open(fs.open(uri, 'rb'))
  hdu = fits.open(cat_uri, fsspec_kwargs={'anon': True}); catalog = Table(hdu[1].data)
  ```
- Catalog columns used: `SOURCE_ID`, `X_IMAGE`, `Y_IMAGE`, `A_IMAGE`, `X_GRISM`, `Y_GRISM`, `THETA_GRISM`, `mag_ROMAN_WFI_NIR_F146`.

## Stack
roman_datamodels>=1.2.0,<1.4, rad>=1.2.1,<1.3, asdf>=6.0,<7, astropy>=8.0.2,<9, asdf-astropy>=0.11.0, gwcs>=1.0.3,<2, s3fs>=2026.4.0, matplotlib>=3.9, numpy>=2.5.4, scipy>=1.17.1, photutils>=3.0.0,<4.

## Recipe
1. Open direct and grism images from S3 (above); catalog from FITS.
2. Direct-to-dispersed mapping: not yet available from calibration files, so the catalog supplies `X_GRISM`, `Y_GRISM`, `THETA_GRISM` (trace reference at 1.55 um).
3. 2-D cutout with `Cutout2D(image, position, size=size[::-1], mode="partial", fill_value=0)` (size = [spatial, 1200 px wavelength]), then `scipy.ndimage.rotate(flux2D, theta)`.
4. Wavelength axis (approximation): `wave2D = idy2D * 0.0011 + 1.55` (micron/px, 11 A/px, zero point 1.55 um at the cutout centre).
5. Box extraction:
   ```python
   cond = np.abs(idx2D[:, 0]) < extract_size / 2        # extract_size = A_IMAGE * factor
   flux1D = np.nansum(flux2D[cond, :], axis=0); ferr1D = np.sqrt(np.nansum(ferr2D[cond, :]**2, axis=0))
   ```
6. Optimal (Horne 1986): spatial profile from direct-image stamp (`stamp - median`, sum along dispersion, normalise); `ivar=1/err**2`; `flux1D = sum(ivar*P*f)/sum(ivar*P**2)`; `ferr1D = sqrt(1/sum(ivar*P**2))`; masked arrays for non-finite/err<=0.
7. Mask neighbours in direct stamp: `detect_sources(data - skybkg, thresh, n_pixels=5)`; zero out segments other than the central one.
8. `do_full_extraction(entry, ...)` wraps all steps; `size_spatial = clip(A_IMAGE*size_factor, 10, 500)` (use 25 for galaxies).
9. Examples: bright stars, galaxies, close emission-line pairs, and an overlapping star+galaxy spectrum case (needs decontamination, not done).

## Visualisation
- Both images: `imshow(..., cmap=plt.cm.Greys, origin="lower")` with `vmin = median - 1.5*std`, `vmax = median + 3*std` (`get_vmin_vmax`), side by side with `sharex/sharey`.
- Source overlays on direct image: red `Circle((X_IMAGE, Y_IMAGE), radius=A_IMAGE*3.5, facecolor="none", edgecolor="r")`; on the grism image: rotated `Rectangle` 50x1200 px at (`X_GRISM`, `Y_GRISM`) with `angle=THETA_GRISM-90` (only sources with F146 < 18).
- 2-D spectrum via `pcolormesh(wave2D, idx2D, flux2D, ...)`, x-limits 0.9-2.0 um, y +/-40 px; direct stamp (rotated 90) as a narrow left panel (width_ratios 1:6).
- Extraction boxes as dashed `hlines` coloured with `plt.cm.Set1`; 1-D spectra via `errorbar` (markersize 0, thin error bars); y-limit `0 .. 1.3*max` from 1-100 percentile around 1.5 um.
- Axis labels: "Wavelength [um]", "Flux [DN/s]".

## Gotchas
- Explicit disclaimer: vastly simplified vs the GDPS pipeline; no trace rectification, constant 11 A/px dispersion, no flux calibration (DN/s), no decontamination of overlapping spectra.
- `scipy.ndimage.rotate` does not conserve flux.
- Cutouts at detector edges are zero-filled (`mode="partial"`).
- Coordinate convention: catalog X/Y are in the image frame; spectra assumed along y; direct stamp rotated 90 degrees to match.
- Optimal extraction without masking neighbours in the stamp is wrong.
- Direct-to-grism transform is provisional (tools "still under development").
- Notebook last updated 2025-09-30; data folder is `roman-2026.2`.
- Spectroscopic content on the Nexus is described as limited.

## Browser / JS angle
- Portable (inference): reading the grism `_cal` ASDF over anonymous S3 range requests is the same path as imaging; the catalog is FITS (not parquet) so a binary-table reader would be needed. Direct/grism side-by-side viewer with linked pan/zoom and the median+sigma stretch is straightforward.
- Overlays (circles with `A_IMAGE`, rotated trace boxes from `X_GRISM/Y_GRISM/THETA_GRISM`) are plain canvas/SVG.
- Box extraction and Horne extraction are small array ops, feasible in JS on a cutout, but only meaningful with a correct wavelength solution (notebook's is an approximation).
- Needs Python prep (inference): real grism wavelength/trace solutions (GDPS, not public yet), decontamination, flux calibration.
- Out of scope for an imaging explorer unless grism data become a product; keep as a low-priority "spectra" view.
