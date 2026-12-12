# stips — Space Telescope Imaging Product Simulator (WFI imaging)

- **Source:** `notebooks/stips/stips.ipynb` (+ `notebook_data_dependencies.py`)
  https://github.com/spacetelescope/roman_notebooks/blob/main/notebooks/stips/stips.ipynb

## Use it for
- "Simulate a multi-detector (WFI01..WFI18) Roman image from a catalog or generated stellar/galaxy population."
- "Apply distortion, flat/dark/read-noise residuals to a simulated scene."
- "Make a dithered/rotated set of exposures of one scene (offsets with RA/Dec/PA)."
- "Clip a PSF from the STIPS library and inject an artificial point source into an image."
- "What are the STIPS catalog columns and flux units?"

## Data
- Output: FITS (not ASDF) from `obm.finalize(mosaic=False)`; image in extension 1 (`fits.getdata(f, ext=1)`); units counts/s.
- Input catalogs: IPAC text or FITS BinTable; "mixed" catalog columns `id, ra, dec, flux, type ('point'|'sersic'), n, re, phi, ratio, notes, units`; header keys `TYPE='mixed'`, `FILTER='F129'`. `units`: `p` photons/s, `e` electrons/s, `j` Jansky, `c` counts/s.
- Reference data (via `ndd.install_files(packages=['stips','stpsf','pandeia_data','pandeia_psf','synphot'])`, under `${HOME}/refdata/`): env vars `stips_data`, `STPSF_PATH`, `pandeia_refdata`, `PSF_DIR`, `PYSYN_CDBS`.
- PSF cache path set via a `stips_config.yaml` in cwd: `{'psf_cache_location': os.environ["HOME"]}` (workaround for a path bug "to be patched").

## Stack (requirements.txt)
`stips>=2.3.1`, `pandeia.engine==2026.1` (pinned exactly), `stsynphot>=1.5.1`, `astropy>=8.0.2,<9`, `esutil>=0.6.17`, `matplotlib>=3.9`; `pyyaml` imported (not listed).

## Recipe
1. `obs = {'instrument':'WFI','filters':['F129'],'detectors':1,'background':'pandeia','observations_id':42,'exptime':300,'offsets':[{'offset_id':1,'offset_centre':False,'offset_ra':0.0,'offset_dec':0.0,'offset_pa':0.0}]}`
2. `obm = ObservationModule(obs, ra=90, dec=30, pa=0, seed=42, cores=6)`
3. Scene: own catalog, or `SceneModule(out_prefix=..., ra=..., dec=...)` then
   `scm.CreatePopulation({'n_stars':100,'age_low':7.5e12,'z_low':-2.0,'imf':'salpeter','alpha':-2.35,'binary_fraction':0.1,'distribution':'invpow','radius':100.0,'radius_units':'pc','distance_low':20.0,...})`
   `scm.CreateGalaxies({'n_gals':10,'z_low':0.0,'z_high':0.2,'rad_low':0.01,'rad_high':2.0,'sb_v_low':30.0,'sb_v_high':25.0,'radius':200.0,'radius_units':'arcsec',...})`
4. `obm.nextObservation()`; `obm.addCatalogue(cat_file)`; `obm.addError()`.
5. `fits_file, _, params = obm.finalize(mosaic=False)`.
6. Multi-detector with distortion: observation dict `'detectors': 3, 'distortion': True, 'background': 0.24` (counts/s/pixel); `residual=` dict keys `residual_flat, residual_dark, residual_cosmic, residual_poisson, residual_readnoise`.
7. PSF injection: `ai = AstroImage(); ai.detector='WFI01'; ai.filter='F129'; psf = ai.make_epsf_array()[0][0][0]`; `place_source(xpix, ypix, flux, img, psf, boxsize=psf.shape[0]//8, psf_center=(psf.shape[0]-1)//2)` (flux in DN/s).

## Gotchas
- STIPS does not support pixel saturation or non-linearity residuals (documented caveat).
- Notebook inconsistency: first `ObservationModule` call uses `residual=`, second `residuals=`; check STIPS docs for the right keyword (unclear).
- Offsets (`offset_ra` 2.0, 10.0) are in degrees in the example; `offset_pa` degrees.
- Depends on Pandeia (`background: 'pandeia'`) and its refdata; large reference downloads (several minutes).
- Population generation takes ~1 min each. Catalogue `flux` in the example is Jansky (`units='j'`), tiny values (2.3e-4 Jy).
- Last updated 2025-01-08 (older than the other notebooks).

## Browser / JS angle
- Python-only, offline; FITS output, not ASDF. (Inference) Not a data source for roman-explorer; only a generator of test images. Needs `pandeia` refdata + 5 data packages.
- Worth noting: STIPS PSF library (`make_epsf_array`) is a supersampled PSF per detector/filter, comparable to STPSF/psf_reffile.
