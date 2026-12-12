---
name: roman-data
description: How the Roman Space Telescope team approaches data access, processing and visualisation, distilled from the official roman_notebooks (one reference per notebook) plus facts verified in this project. Use before answering or building anything that touches Roman data — finding or downloading files (MAST, S3, Nexus), reading ASDF/GWCS, L1–L4 products and units, cutouts, mosaics/skycells, catalogs, stretching and colouring images, footprints and visibility, photometry, galaxy shapes, spectra, PSFs, filters, simulations, CRDS reference files — and when deciding what can run in the browser versus a Python prep step.
---

# Roman data reference

Source: [spacetelescope/roman_notebooks](https://github.com/spacetelescope/roman_notebooks) at commit 4128162 (2026-12-12). On the Roman Research Nexus, `references/roman_notebooks` is a read-only clone of this repo that re-syncs on every login, so the two match (checked 2026-12-12: same 25 notebook folders). Every reference file follows the same outline: **Use it for · Data · Stack · Recipe · Gotchas · Browser / JS angle**. Load only the files the question needs.

**Read first, always:** [verified-in-this-project.md](references/verified-in-this-project.md), which covers live MAST/S3 access, the L3 coadd byte layout and the skycell WCS. It wins over notebook text for L3 coadds.

## Route the question

| The question is about… | Read | Then maybe |
|---|---|---|
| Finding Roman files: program, filter, position, level | [data_discovery_and_access](references/data_discovery_and_access.md) | verified-in-this-project |
| Reading an ASDF file, its tree, units, DQ bits, WCS | [working_with_asdf](references/working_with_asdf.md) | verified-in-this-project |
| Showing an image well: stretch, colour map, WCS grid, compass | [data_visualization](references/data_visualization.md) | [measuring_galaxy_shapes](references/measuring_galaxy_shapes.md) (asinh cutouts) |
| Interactive viewing, blinking dithers, catalog markers | [jdaviz_data_visualization](references/jdaviz_data_visualization.md) | |
| A cutout around a target | [roman_cutouts](references/roman_cutouts.md) | [time_domain_simulations](references/time_domain_simulations.md) |
| Combining exposures into a mosaic or co-add, skycells | [mosaic_pipeline](references/mosaic_pipeline.md) | verified-in-this-project |
| Raw data to calibrated (L1 → L2), re-running steps | [exposure_pipeline](references/exposure_pipeline.md) | [crds_reference_files](references/crds_reference_files.md) |
| "Is my target covered or observable, and when?" | [footprint_visualization](references/footprint_visualization.md) | [roman_target_visibility_tool](references/roman_target_visibility_tool.md) |
| Sky background level by date or position | [rbvt](references/rbvt.md) | |
| Catalog queries (cone, ADQL/TAP), source lists | [catalog_database_access](references/catalog_database_access.md) | [data_discovery_and_access](references/data_discovery_and_access.md) (`_cat.parquet`) |
| Flux, magnitudes, aperture photometry, zero points | [aperture_photometry](references/aperture_photometry.md) | [synphot](references/synphot.md), [crds_reference_files](references/crds_reference_files.md) (photom, area) |
| Galaxy shapes, ellipticity, Sérsic fits | [measuring_galaxy_shapes](references/measuring_galaxy_shapes.md) | [stpsf](references/stpsf.md) |
| Light curves, transients, difference imaging | [time_domain_analysis](references/time_domain_analysis.md) | [time_domain_simulations](references/time_domain_simulations.md) |
| Grism or prism spectra | [grism_spectral_extraction](references/grism_spectral_extraction.md) | |
| Filters, bandpasses, wavelengths, colour mapping | [synphot](references/synphot.md) | [crds_reference_files](references/crds_reference_files.md) (photom) |
| PSFs, FWHM, encircled energy | [stpsf](references/stpsf.md) | [crds_reference_files](references/crds_reference_files.md) (epsf) |
| Calibration reference files (flat, dark, gain, distortion, area…) | [crds_reference_files](references/crds_reference_files.md) | |
| Simulated survey data (GBTDS, HLWAS) on public S3 | [ccs_simulations](references/ccs_simulations.md) | |
| Simulating images or scenes | [romanisim](references/romanisim.md) | [stips](references/stips.md) |
| Exposure time, S/N, limiting magnitude | [pandeia](references/pandeia.md) | [rist](references/rist.md) |
| Guiding and jitter telemetry | [guiding_diagnostics_dashboard](references/guiding_diagnostics_dashboard.md) | |
| Ground-test (TVAC) ramps, saturation | [wfi_tvac_brightstar](references/wfi_tvac_brightstar.md) | |

## Cross-cutting facts (from all 38 notebooks)

- **Levels and units:** L1 is a 4096² ramp. L2 `_cal` is 4088² in DN/s; the DN/s → MJy/sr factor is `meta.photometry` (`photmjsr`), and sr per pixel is `pixelareasr` or the AREA file. L3 `_coadd` is MJy/sr. L4 `_cat.parquet` fluxes are nJy (AB = −2.5 log10(f) + 31.4). The AB zero point is `-2.5*log10(photmjsr*pixelareasr*1e6/3631)`.
- **Filters:** F062, F087, F106, F129, F146 (wide), F158, F184, F213. The notebooks print no pivot wavelengths: compute them from PHOTOM `phot_table[F].wavelength` and `.effective_area` ([synphot](references/synphot.md)).
- **Pixels are 0-indexed** in every product; GWCS takes (x, y). The notebooks only use GWCS. The one FITS route is `meta.wcs.to_fits_sip()`. L2 has polynomial distortion, which astrocut doesn't implement. L3 skycells are plain TAN (verified file).
- **Stretch habits:** asinh with a percentile clip (95 for L2, 99.5 for mosaics), or fixed limits (L2 0.25–75 DN/s; L3 asinh 0.25–1 MJy/sr). `origin='lower'`. DQ ≠ 0 is shown as NaN or white. ZScale for guide windows. `afmhot` / `gray_r` for cutouts. The notebooks call stretches "arbitrary": choose per image.
- **Catalog overlays without Python:** `_cat.parquet` has `ra`, `dec`, `x_centroid`, `y_centroid`, `is_extended`, `kron_abmag`, `semimajor`, `semiminor`, `orientation_pix`, `fluxfrac_radius_50`, which is enough to draw ellipses in a browser.
- **Access:** every MAST file has a cloud URI (`get_cloud_uri_map`), and cutouts use presigned HTTPS. Several notebooks pin an astroquery fork (`snbianco/astroquery@2026.3`). Public simulated data: `s3://stpubdata/roman/nexus/soc_simulations/` (GBTDS r00340, HLWAS r00342; L1–L4 + previews; tutorial cal files in `tutorial_data/roman-2026.2/`). The GBTDS simulated L2 WCS drifts by up to tens of arcsec until `fix_gbtds_wcs.update_wcs` runs. Roman catalogs aren't in TAP until the first release (2027).
- **CRDS:** reference files aren't on public S3 yet; on Nexus the cache is a read-only mount. A browser reader uses the file's own `meta.photometry` and `meta.wcs`.

## Browser vs Python

| Ports to the browser (TS) | Needs a Python prep step (local or Nexus) |
|---|---|
| L3 coadd read: header + lz4 block 0, TAN WCS (verified) | L2 GWCS with distortion → TAN-SIP or footprints |
| `_preview.png`, `_cat.parquet` overlays | romancal pipelines, CRDS reference files |
| asinh/percentile stretches, RGB composites | PSF modelling (stpsf), simulations (romanisim, stips) |
| RBVT background lookup (HEALPix nside 128 binary), visibility (Sun angle 54–126°) | healsparse footprint maps, pysiaf chip corners (one-off export) |
| | ECSV manifests on Box (convert once to JSON) |

**Unverified for the browser:** CORS on `archive.stsci.edu` and the MAST TAP service. Check before you rely on either.

## Keeping this current

The notebooks change, so re-run the extraction if a reference looks stale: clone the repo, strip outputs, and regenerate the affected file in the same outline. To read the owner's Nexus copy, use `npm run nexus -w @roman-explorer/data -- ls references/roman_notebooks` (credentials in Keychain; see `packages/data/README.md`).
