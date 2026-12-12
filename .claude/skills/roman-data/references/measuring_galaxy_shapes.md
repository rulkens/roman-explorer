# measuring_galaxy_shapes

**Source:** `notebooks/measuring_galaxy_shapes/measuring_galaxy_shapes.ipynb` — https://github.com/spacetelescope/roman_notebooks/blob/main/notebooks/measuring_galaxy_shapes/measuring_galaxy_shapes.ipynb

**Use it for:**
- How do I cut out a postage stamp of a galaxy from a Roman L2 image using the catalog?
- How do I measure ellipticity / position angle / axis ratio (GalSim HSM)?
- How do I fit a Sersic (or bulge+disk) profile to a galaxy cutout with the Roman PSF?
- How do I get the Roman empirical PSF (ePSF) for a given detector position?
- How do I stretch a galaxy cutout for display (asinh, percentile-based)?
- How do I select bright, isolated, extended sources from the catalog?

## Data
- L2 `r0108403001001001001_0009_wfi01_f129_cal.asdf` (real; DN/s, NOT background subtracted).
- L4 source catalog `r0108403001001001001_0009_wfi01_f129_cat.parquet` (from RomanCal `SourceCatalogStep`). Columns used: `ra`, `dec`, `x_centroid`, `y_centroid`, `kron_abmag`, `is_extended`, `nn_distance` (arcsec), `fluxfrac_radius_50` (arcsec), `orientation_pix` (deg, CCW from +x), `semiminor`, `semimajor`.
- Access: `MastMissions(mission='roman')`, `missions.get_product(name)` streams into memory.
- CRDS refs via `crds.getreferences(..., observatory='roman', reftypes=['epsf'])` and `['photom']`.
- Local file `filter_detector_ratios.txt` (biweight effective-area correction per filter/detector) ships next to the notebook.
- stpsf and synphot ref data via `ndd.install_files(packages=['stpsf','synphot'])`.

## Stack
romanisim>=0.16.0,<0.17, roman_datamodels>=1.2.0,<1.4, rad>=1.2.1,<1.3, astroquery fork `git+https://github.com/snbianco/astroquery.git@2026.3`, pandas>=3.0.3, asdf>=6.0,<7, astropy>=8.0.2,<9, asdf-astropy>=0.11.0, gwcs>=1.0.3,<2, s3fs>=2026.4.0, synphot>=1.7.0, galsim>=2.8.4, scipy>=1.17.1, stpsf>=2.3.1, matplotlib>=3.9, numpy>=2.5.4.

## Recipe
1. Open: `file = rdm.open(missions.get_product("..._cal.asdf"))`; `image = file.data`; `file.meta.instrument.optical_element` (band), `.detector`.
2. Select galaxies:
   ```python
   bright = (mag_ab > 16) & (mag_ab < 19) & catalog['is_extended']
   isolated = catalog['nn_distance'] > 30 * 0.11
   gal_tab = catalog[bright & isolated]
   ```
3. Cutout: size = `max(61, int(hlr_pix*10)+1)`, forced odd; `hlr_pix = fluxfrac_radius_50 / 0.11`; slice `image[ymin:ymax, xmin:xmax]` around rounded `x_centroid/y_centroid`.
4. Bad mask: `~isfinite(raw) | (dq & int(dqflags.DO_NOT_USE))>0 | ~isfinite(err) | err<=0` (`from roman_datamodels.dqflags import pixel as dqflags`).
5. Local background = median of 5-px edge ring of the cutout (compare with `sigma_clipped_stats(image)` global median).
6. `cutout = galsim.Image(cut_local, scale=0.11)`, `badpix = galsim.ImageI(bad.astype(np.int32))`.
7. ePSF: `epsf = rdm.open(crds_result['epsf'])`; `epsf.psf[defocus, spectral_type_idx, grid_idx]` shape (defocus, spectral type, 3x3 grid, y, x), 4x oversampled (`epsf.meta.oversample`), grid positions `epsf.meta.pixel_x/pixel_y`; default `G2V`. `psf_obj = galsim.InterpolatedImage(galsim.Image(stamp, scale=0.11/oversampling), flux=1)`.
8. HSM: `galsim.hsm.FindAdaptiveMom(cutout, badpix=badpix, strict=False)` -> `.observed_shape.beta.deg % 180`, `.q`.
   PSF-corrected: `galsim.hsm.EstimateShear(cutout_os, psf_im, badpix=badpix_os, strict=False)` on a 2x oversampled grid (`InterpolatedImage(..., x_interpolant='lanczos5', normalization='sb')`, `drawImage(..., method='no_pixel')`); use `corrected_e1/e2` -> `galsim.Shear(e1=, e2=)`.
9. Sersic flux from synphot: PHOTOM ref `photom.phot_table[band]['wavelength'|'effective_area'|'collecting_area']`, effective area times biweight factor, divide by collecting area -> `syn.SpectralElement(syn.models.Empirical1D, ...)`; `syn.SourceSpectrum(syn.models.ConstFlux1D, amplitude=mag*u.ABmag)`; `np.trapezoid(obs(waves), x=waves)`.
10. Model: `galsim.Sersic(n, half_light_radius=hlr, flux=influx).shear(q=q, beta=pa*galsim.degrees)`, `galsim.Convolve(ser, psf_obj)`, `drawImage(image=img, offset=..., method='no_pixel', gain=1.8, area=collecting_area_cm2)`.
11. Fit: `curve_fit(sersic_mod, cutout, cutout.array.flatten(), sigma=err_img, p0=p0, bounds=(lower, upper))`; bad pixels get `err=1e10`. n bounds 0.3-6.2 (GalSim limit).
12. Optional double Sersic (n=4 bulge + n=1 disk) compared by reduced chi2 and BIC.

## Visualisation
- Cutouts: `simple_norm(cut_local[~bad], 'asinh', vmin=-0.05*vmax, vmax=vmax)`, `vmax = np.percentile(..., 99.5)`; bad pixels shown as NaN; `origin='lower'`; default cmap (viridis); colorbar label "DN / s". Raw vs background-subtracted shown side by side with shared norm.
- PSF panels: `simple_norm(data, 'log', percent=99.9)`.
- Fit panels: 2x2 (cutout, init model, best fit, residual) all with `simple_norm(..., 'linear', vmin=-0.1*vmax, vmax=vmax)` (linear because residuals go negative).
- Sanity scatter of RA/Dec (every 100th source).

## Gotchas
- L2 images are NOT background subtracted; global median is biased by sources, so use local edge background.
- Catalog `fluxfrac_radius_50` is in arcsec; pixel scale hard-coded 0.11"/px.
- `x_centroid/y_centroid` are 0-indexed pixels; cutouts near detector edges are truncated.
- Roman PSF only ~1.5-2 px wide: HSM `EstimateShear` fails ("object is too small") unless oversampled; use `method='no_pixel'` because ePSF and data are already pixel-integrated.
- Effective-area curves lack the latest empirical correction; hence the `filter_detector_ratios.txt` factor (preliminary).
- Gain 1.8 e-/DN is an assumed generic value.
- `corrected_g1/g2` are not populated for REGAUSS; use `corrected_e1/e2` (distortions).
- Fit can raise if bounds are too tight for other selections; position angle degenerate mod 180.
- ePSF reference file currently contains only the focused case (defocus index 0).
- BIC/chi2 ignore PSF mismatch and structure (spiral arms).

## Browser / JS angle
- Portable (inference): catalog parquet read, filtering by `kron_abmag`/`is_extended`/`nn_distance`, click-to-open galaxy cutouts from the L2 array (ASDF slice), local-edge background subtraction, asinh stretch with 99.5-percentile vmax, DQ `DO_NOT_USE` masking.
- Catalog columns `orientation_pix`, `semimajor`, `semiminor`, `fluxfrac_radius_50` can drive ellipse overlays directly without any fitting.
- Needs Python prep (inference): GalSim HSM, Sersic fits, ePSF/PHOTOM CRDS access, synphot. Could be offline batch jobs producing a per-source shape table.
- Out of scope for an imaging explorer: shear/PSF-correction science, model fitting.
