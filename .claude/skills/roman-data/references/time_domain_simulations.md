# time_domain_simulations — simulated Type Ia supernova light curve injected into Roman L2 images

- **Source:** `notebooks/time_domain_simulations/time_domain_simulations.ipynb` (+ `sn1a.gif`, `notebook_data_dependencies.py`)
  https://github.com/spacetelescope/roman_notebooks/blob/main/notebooks/time_domain_simulations/time_domain_simulations.ipynb

## Use it for
- "Simulate a transient / variable source across many epochs in Roman WFI images?"
- "Make a SALT3-NIR supernova light curve in Roman filters and convert to maggies?"
- "Inject a source into L2 `cal.asdf` and cut out a small ASDF around it (astrocut `ASDFCutout`)?"
- "Get RA/Dec for a science pixel on detector N for a given WFI pointing (pysiaf)?"
- "What are the three strategies for time-domain simulation (L1 per epoch vs L2 injection)?"

## Data
- Inputs: a host-galaxy catalog (astropy `Table`), `sncosmo` model (SALT3-NIR) and epoch dates.
- Intermediate: L1 `*_uncal.asdf` (romanisim) -> L2 `*_cal.asdf` (`romancal` ExposurePipeline); injection catalog (maggies).
- Outputs: per-epoch 400x400 px ASDF cutouts `roman_sn1a_{day}_f129.asdf` (tree `['roman']['data']`), `sn1a.gif`.
- Reference data: `ndd.install_files(packages=['stpsf'])` (`STPSF_PATH`); CRDS for the simulation and pipeline.

## Stack (requirements.txt)
`romanisim>=0.16.0,<0.17`, `romancal>=1.2.0`, `roman_datamodels>=1.2.0,<1.4`, `rad>=1.2.1,<1.3`, `crds>=14.0.6`, `asdf>=6.0,<7`, `asdf-astropy>=0.11.0`, `astropy>=8.0.2,<9`, `gwcs>=1.0.3,<2`, `galsim>=2.8.4`, `pysiaf>=0.25.0`, `sncosmo>=2.12.1`, `astrocut>=1.5.0`, `stpsf>=2.3.1`, `numpy>=2.5.4`, `matplotlib>=3.9`.

## Recipe
Three strategies: (1) L1 per epoch with full per-epoch catalog + pipeline; (2) L1 per epoch of static sources + inject at L2; (3) ONE L1, calibrate once, inject into copies of the L2 per epoch (used here; cheapest, but identical noise/background each epoch). Injection into L1 is not supported.
1. Pointing: `PointWFI(ra=72.5, dec=-30.7)` (class from the romanisim notebook plus `get_detector_coords(detector, x, y)` using `pysiaf.Siaf('Roman')[f'WFI{detector:02d}_FULL'].sci_to_sky(x+1, y+1)`); host at `(1, 2043.5, 2043.5)`.
2. Host catalog: `Table({'ra':..,'dec':..,'type':['SER'],'n':[1.5],'half_light_radius':[6.0],'pa':[30.0],'ba':[0.3],'F129':[10**(-0.4*15)],'F184':[...]})`.
3. L1: `run_romanisim(galaxy_cat, ra=..., dec=..., ma_table_number=3, optical_element='F129', level=1, filename='r9999901001001001001')`.
4. Calibrate: `ExposurePipeline.call('..._uncal.asdf', save_results=True, steps={'source_catalog': {'skip': True}, 'tweakreg': {'skip': True}})`; open with `rdm.open('..._cal.asdf')`.
5. Light curve: `sn_model = sncosmo.Model(source='salt3-nir')`; `sn_model.set(z=1.2, t0=t0, x1=1, c=1)`; `sn_model.set_source_peakmag(20, 'f158', 'ab')`; `tmp = sn_model.bandmag('f129', 'ab', obs_dates)`; `maggies = 10**(-0.4*tmp)`. Epochs: `delta_times = np.arange(-40, 115, 5)`, `t0 = Time('2027-06-08T13:25:42').mjd`.
6. SN position: `sn_ra, sn_dec = dm_f129.meta.wcs(2000, 2000)` (pixel -> sky via gwcs).
7. Inject: `result = inject_sources_into_l2(dm_f129.copy(), catalog, psftype="stpsf")` with `catalog` from `make_cat([ra],[dec],{'F129': flux})` (valid filters F062 F087 F106 F129 F146 F158 F184 F213, type `PSF`).
8. Cutout: `result.save('f129_{day}.asdf'); ASDFCutout('f129_{day}.asdf', cutout_coord, 400).asdf_cutouts['cutout'][0].write_to(...)`.
9. GIF: matplotlib `ArtistAnimation` + `PillowWriter(fps=15)`; display `asinh` norm `simple_norm(data, 'asinh', vmin=0.5, vmax=3)`, `cmap='afmhot'`.

## Gotchas
- Before injection `importlib.reload(parameters)`; injection uses romanisim library defaults, not CRDS (`parameters.reference_data` entries were set to None for the L1 sim).
- `astrocut` needs files on disk (notebook says "this is BAD", will change); astrocut cutouts may lose `meta.photometry` and `exposure.start_time` (commented-out code copies them back; the fix is shown only as comments, so unclear if required).
- Cutout warnings suppressed: "Polynomial distortion is not implemented" (astropy.wcs) and `AstropyDeprecationWarning` for FITS naming.
- Flux units are maggies; filter names for sncosmo are lower-case (`'f129'`).
- `PointWFI` default position_angle here is 60.0 (romanisim notebook uses -60.0). Epoch loop takes minutes.
- The F184 branch is commented out throughout.

## Browser / JS angle
- Python-only, offline. (Inference) Source of a useful small-ASDF test fixture: a 400x400 cutout ASDF with `roman.data` and (optionally) `meta.photometry` (`conversion_megajanskys`, `pixel_area`), ideal for testing a time-series/blink viewer.
- Image stretch used: asinh, vmin 0.5, vmax 3 in L2 units (DN/s) on this simulated field, afmhot colormap.
- Pixel -> sky comes from the gwcs in `meta.wcs`; browsers need a JS reimplementation or precomputed TAN approximation (inference).
