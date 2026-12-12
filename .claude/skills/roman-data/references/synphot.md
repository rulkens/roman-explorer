# synphot — synthetic photometry with Roman WFI effective-area curves

- **Source:** `notebooks/synphot/synphot.ipynb` (+ `filter_detector_ratios.txt`)
  https://github.com/spacetelescope/roman_notebooks/blob/main/notebooks/synphot/synphot.ipynb

## Use it for
- "Where do I get the Roman WFI filter bandpasses / effective area curves (for colour mapping)?"
- "What are the pivot wavelength, bandwidth, FWHM of F129?"
- "What AB / Vega mag / Jy / electrons per second does a star give in F158?"
- "Compare Roman F158 with JWST NIRCam F150W and HST WFC3/IR F160W."
- "Build a model SED (Phoenix, power law, Gaussian lines, reddening) and observe it."

## Data
- Filter curves come from the CRDS **PHOTOM** reference file, one per detector (`phot_table.{FILTER}.wavelength` (micron), `.effective_area` (m^2)). Filters: `F062 F087 F106 F129 F146 F158 F184 F213`.
- Correction factors: `filter_detector_ratios.txt` (145 lines; header `# Filter Detector Nstars Weighted_mean ... Biweight_mean ...`; read with `Table.read(..., format='ascii.commented_header')`).
- Spectral atlases (`PYSYN_CDBS`) via `ndd.install_files(packages=['synphot','stpsf'])`; HLSP reference atlases from archive.stsci.edu, under `${HOME}/refdata/grp/redcat/trds/`.
- Env: `CRDS_SERVER_URL`, `CRDS_CONTEXT` (Nexus default context); `crds` also needs `CRDS_PATH` if local.

## Stack (requirements.txt)
`synphot>=1.7.0`, `stsynphot>=1.5.1`, `stpsf>=2.3.1`, `crds>=14.0.6`, `roman_datamodels>=1.2.0`, `astropy>=8.0.2,<9`, `numpy>=2.5.4`, `matplotlib>=3.9`, `requests>=2.32.5`.

## Recipe
1. Fetch PHOTOM: 
   `meta = {'ROMAN.META.INSTRUMENT.NAME':'WFI','ROMAN.META.INSTRUMENT.DETECTOR':'WFI01','ROMAN.META.EXPOSURE.START_TIME':'2026-12-07T00:00:00'}`
   `ref_files = crds.getreferences(meta, reftypes=['photom'], observatory='roman'); photom = rdm.open(ref_files['photom'])`
2. Apply per-filter/detector correction: `factor = float(row['Biweight_mean'][0])`, `area = u.Quantity(photom.phot_table[filt]['effective_area'], u.m**2) * factor`.
3. Bandpass: `syn.SpectralElement(syn.models.Empirical1D, points=wave, lookup_table=area.to_value(u.m**2))`.
4. Properties: `band.pivot()`, `band.photbw()`, `band.fwhm()`.
5. Other missions: `stpsf.NIRCam()._get_synphot_bandpass('F150W')`, `stsyn.band('wfc3, ir, f160w')`, `stsyn.band('johnson, v')`.
6. Source: `stsyn.grid_to_spec('phoenix', 3400, -0.5, 1.5)` (Teff, [M/H], logg); `.normalize(22.5*u.ABmag, band=...)`; reddening `syn.ReddeningLaw.from_extinction_model('mwavg').extinction_curve(2.3)`; `syn.SourceSpectrum(syn.models.PowerLawFlux1D(5*u.mJy, 1.5*u.micron, -1))`; Gaussians `GaussianFlux1D`.
7. Observe: `obs = syn.Observation(spec, band)`; `obs.effstim(u.ABmag)`, `obs.effstim(syn.units.VEGAMAG, vegaspec=vega)`, `obs.effstim(u.Jy)`, `obs.countrate(area=1*u.m**2)`.

## Gotchas
- PHOTOM curves are **effective area in m^2**, not unitless throughput. Use `area=1*u.m**2` in `countrate`; normalise to peak to compare shapes with HST/JWST throughputs.
- PHOTOM curves do NOT yet include the latest empirical correction factors; the notebook multiplies by `Biweight_mean` from `filter_detector_ratios.txt` (temporary step, to be removed when PHOTOM is updated).
- `countrate` prints `ct / s` but for Roman this is electrons/s, not DN/s as in L2 products.
- Curves have long zero tails: trim to non-zero (+5 sample pad) before plotting.
- PHOTOM is per detector (WFI01..WFI18) and time-dependent via CRDS; filter-curve differences between detectors are small but real.
- Warning that a spectrum is extrapolated can be ignored.

## Browser / JS angle
- Python-only, offline. But the key input is data a browser could use: (inference) the per-filter wavelength + effective-area arrays for the 8 imaging filters (from PHOTOM) are what a colour-mapping layer needs (pivot wavelength to pick RGB assignments, curves to weight). Numeric values are not printed in the notebook (outputs removed); compute with step 3-4 and export to JSON.
- Filter -> wavelength ordering F062<F087<F106<F129<F146(wide)<F158<F184<F213 is evident from names (hundreds of nm) but no pivot values are in the text.
