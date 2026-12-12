# romanisim — simulate WFI L1 / L2 ASDF images with Roman I-Sim

- **Source:** `notebooks/romanisim/romanisim.ipynb` (+ `catalog_gaia-270p94_m0p2-result.ecsv`, `notebook_data_dependencies.py`)
  https://github.com/spacetelescope/roman_notebooks/blob/main/notebooks/romanisim/romanisim.ipynb

## Use it for
- "Make a fake Roman WFI exposure (L1 ramp or L2 cal) as ASDF for testing a viewer or pipeline."
- "Build a source catalog (Gaia stars + synthetic Sersic galaxies) in romanisim format."
- "Simulate a 4-point BOXGAP4 dither across several SCAs."
- "Inject a point source into an existing L2 image (completeness tests)."
- "What does a `*_cal.asdf` / `*_uncal.asdf` look like and how is it named?"

## Data
- Output L1: `*_uncal.asdf`, ramp cube DN, shape (N resultants, 4096, 4096). Output L2: `*_cal.asdf`, DN/s, shape (4088, 4088).
- Written as `af.tree = {'roman': im}`; filename pattern `r0003201001001001004_0001_wfi01_f106_cal.asdf` (`_wfi{sca:02d}_{filter lower}_`).
- Input catalog: `astropy.table.Table` / ECSV with `ra`, `dec`, `type` (`PSF` or `SER`), per-filter flux columns named `F062 F087 F106 F129 F146 F158 F184 F213`, in **maggies** (1 maggie = 3631 Jy, so 2e-8 maggie ~ 19.25 AB mag).
- Reference data: CRDS reference files (`usecrds=True`, downloaded on first run, several minutes); STPSF data package (`ndd.install_files(packages=['stpsf'])` -> `$STPSF_PATH`, under `${HOME}/refdata/`).
- Gaia DR3 via `astroquery.gaia` (async, slow); the repo ships a local ECSV fallback.
- Sample L2 on public S3: `s3://stpubdata/roman/nexus/soc_simulations/tutorial_data/roman-2026.2/r0003201001001001004_0001_wfi01_f106_cal.asdf` (anon `s3fs.S3FileSystem(anon=True)`).

## Stack (requirements.txt)
`romanisim>=0.16.0,<0.17`, `romancal>=1.2.0`, `roman_datamodels>=1.2.0,<1.4`, `rad>=1.2.1,<1.3`, `crds>=14.0.6`, `asdf>=6.0,<7`, `astropy>=8.0.2,<9`, `asdf-astropy>=0.11.0`, `gwcs>=1.0.3,<2`, `galsim>=2.8.4`, `stpsf>=2.3.1`, `numpy>=2.5.4`, `s3fs>=2026.4.0`, `dask[complete]` (extra), `pysiaf` (dither section, not pinned here), `astroquery` from a fork: `astroquery@git+https://github.com/snbianco/astroquery.git@2026.3`.

## Recipe
1. Reference data: `ndd.install_files(packages=['stpsf']); ndd.setup_env(result)`.
2. Catalog (Gaia): filter `result['classprob_dsc_combmod_star'] >= 0.7` and `phot_g_mean_mag > 16.5`, then
   `gaia.gaia2romanisimcat(result, Time(obs_time), fluxfields=set(bandpass.galsim2roman_bandpass.values()))`; drop rows with non-finite `F*`/`ra`/`dec`.
3. Synthetic galaxies / stars:
   `catalog.make_galaxies(SkyCoord(ra, dec, unit='deg'), n_gal, radius=radius, index=0.4, faintmag=22, hlr_at_faintmag=0.3, bandpasses=optical_element, rng=None, seed=seed)`; `catalog.make_stars(..., index=5/3., truncation_radius=None, ...)`; merge with `vstack`.
4. Force CRDS: `for k in parameters.reference_data: parameters.reference_data[k] = None`.
5. Metadata + WCS:
   `metadata = ris.set_metadata(date=obs_date, bandpass='F106', sca=1, ma_table_number=1018, usecrds=True)`
   `wcs.fill_in_parameters(metadata, SkyCoord(ra, dec, unit='deg', frame='icrs'), boresight=False, pa_aper=0.0)`
6. Simulate: `im, extras = risim.simulate(metadata, full_catalog, usecrds=True, psftype='stpsf', level=2, persistence=None, rng=galsim.UniformDeviate(seed))` (`level=1` for ramp). Not saved unless you write it; `del im, extras` afterwards.
7. Save: `im.meta.filename = filename; af = asdf.AsdfFile(); af.tree = {'roman': im}; af.write_to(filename)`.
8. Dither: custom `PointWFI(ra, dec, position_angle)` class (pysiaf `Siaf('Roman')['WFI_CEN']`, `.dither(x_offset, y_offset)` via `idl_to_sky`). BOXGAP4 offsets (arcsec, ideal X/Y): (0,0), (-205.20, 0.88), (-204.32, 206.08), (0.88, 205.20).
9. Parallel SCAs: `dask.distributed.Client(n_workers=n_detectors, processes=True)`; `client.submit(run_romanisim, full_catalog, ra=..., sca=i+1)`; 3 SCAs on a large Nexus server.
10. Inject into L2: `result = inject_sources_into_l2(dm.copy(), tab, psftype="stpsf", gain=2)`; `dm = rdm.open(...)`; pixel->sky via `dm.meta.wcs(1000, 1000)`.

## Gotchas
- One detector (SCA 1-18) per `simulate` call; run time is minutes, memory heavy. Notebook asks for a medium Nexus server.
- 1/f noise is NOT simulated. Persistence is only default-set (`persistence=None` in the single-image run).
- Exclude bright stars (G <= 16.5): max PSF stamp size produces box-shaped artefacts (flagged "to be fixed").
- Without CRDS (scalar defaults) is "not recommended"; `inject_sources_into_l2` does not use CRDS, so reload `parameters` (`importlib.reload(parameters)`) first.
- L2 zeropoints convert DN/s -> MJy/sr and include the gain; gain in `inject_sources_into_l2` must match the photom reference file.
- `nest_asyncio2.apply()` needed in the notebook before the Gaia async query; Gaia query can take minutes.
- Detector numbering: `sca` 1-18 maps to `WFI01`..`WFI18`.

## Browser / JS angle
- Python-only, offline; no browser path. (Inference) Useful as a generator of test fixtures: small L2 `*_cal.asdf` for roman-explorer ASDF loading tests, or take the public S3 sample file above.
- File naming (`_wfiNN_<filter>_cal.asdf`), 4088x4088 L2 vs 4096x4096 L1, and DN/s units are the facts worth encoding in the reader.
- Catalog flux is in maggies; AB mag = -2.5 log10(maggies).
