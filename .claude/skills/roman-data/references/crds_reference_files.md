# crds_reference_files — CRDS overview + 12 WFI reference file types

- **Source:** `notebooks/crds_reference_files/` : `crds_reference_files.ipynb` (overview) and `{area,bad_pixels_mask,dark,distortion,flat,gain,linearity,photom,psf,readnoise,reference_pixel,saturation}_reffile.ipynb`, `README.md`, `requirements.txt`
  https://github.com/spacetelescope/roman_notebooks/blob/main/notebooks/crds_reference_files/<name>.ipynb

## Use it for
- "Which calibration reference file does the pipeline use for X, and how do I fetch it with the `crds` API?"
- "What are the arrays/units inside the DARK / FLAT / GAIN / PHOTOM / AREA / DISTORTION file?"
- "How do I convert DN/s to MJy/sr or an AB zero point (PHOTOM)? What is the pixel solid angle (AREA)?"
- "Which keywords (ROMAN.META...) select each reference file type?"
- "What is a CRDS context (pmap/imap/rmap), USEAFTER, `roman-edit`?"

## Data (shared)
- All reference files are ASDF, opened with `rdm.open(path)` (roman_datamodels), same as science products; `.info()` lists contents.
- Env vars: `CRDS_SERVER_URL`, `CRDS_CONTEXT` (pmap), `CRDS_PATH` (local cache), `CRDS_OBSERVATORY`. On the Nexus all are preset and the cache is a **read-only S3 mount**; locally set them yourself.
- Servers: ops instance `https://roman-crds.stsci.edu` (web UI lists contexts at `/display_all_contexts/`). "In the future" reference files also on AWS S3 (not yet).
- Per-detector files: WFI01..WFI18; imaging arrays 4088x4088 science pixels (4096 incl. reference pixels; L1 raw 4096x4096).

## Stack (requirements.txt)
`crds>=14.0.6`, `roman_datamodels>=1.2.0,<1.4`, `asdf-astropy>=0.11.0`, `gwcs>=1.0.3,<2`, `astropy>=8.0.2,<9`, `synphot>=1.7.0`, `stsynphot>=1.5.1`, `stpsf>=2.3.1`, `numpy>=2.5.4`, `pandas>=3.0.3`, `matplotlib>=3.9`, `requests>=2.32.5`.

## Overview recipe
1. Selection dict (all-caps keys, prefix `ROMAN.META.`):
   `meta = {'ROMAN.META.INSTRUMENT.NAME':'WFI','ROMAN.META.INSTRUMENT.DETECTOR':'WFI01','ROMAN.META.INSTRUMENT.OPTICAL_ELEMENT':'F158','ROMAN.META.EXPOSURE.START_TIME':'2026-01-01 00:00:00'}`
2. Names only: `crds.getrecommendations(meta, reftypes=['mask','flat'], observatory='roman')`.
3. Names + download to cache: `ref_files = crds.getreferences(meta, reftypes=['mask','flat'], observatory='roman')` -> local paths.
4. Context: `os.environ['CRDS_CONTEXT'] = 'roman-edit'` (latest) or a pinned `'roman_0104.pmap'`; default: `crds.get_default_context("roman")`; fetch rules: `api.dump_mappings(pmap)` (`from crds.client import api`).
5. Browse mappings: `ctx = crds.get_symbolic_mapping(pmap); ctx.mapping_names()`; `crds.rmap.load_mapping(name).todict()` (`parkey`, `parameters`: DETECTOR / USEAFTER / REFERENCE).
6. By filename: `crds.sync.SyncScript(f"crds.sync --files {name}")()` (CLI: `crds sync --files <f> --output-dir=<dir>`).
- Match rule: the file with the closest PRECEDING `USEAFTER` date before `EXPOSURE.START_TIME`.
- Mapping tiers: PMAP (context, set by `CRDS_CONTEXT`) -> IMAP (instrument) -> RMAP (per reftype).

## Gotchas (all types)
- Reference files are "a work in progress and will be updated several times before launch"; pre-launch values (e.g. darks all zero) are placeholders.
- Required keys differ by type; wrong/missing keys give no match. `EXPOSURE.TYPE` values like `WFI_IMAGE`.
- `getreferences` key in the result is the lowercase reftype (`ref_files['photom']`); reftypes: `mask flat dark gain readnoise saturation linearity inverselinearity integralnonlinearity refpix distortion photom area epsf`.
- CRDS context is server-dependent; the pipeline and your ad hoc retrieval must use the same context for consistency.

## Per-type sections
Keys listed beyond `INSTRUMENT.NAME` + `EXPOSURE.START_TIME` (always required).

### AREA (`reftypes=['area']`) : DETECTOR
- `area.data`: 2D pixel solid angle in **steradians** per pixel; used by photom step for extended sources / surface brightness -> flux.
- Browser (inference): per-pixel area map = distortion-induced pixel size variation; needed to convert MJy/sr to per-pixel Jy accurately.

### MASK (bad pixel mask, `['mask']`) : DETECTOR
- Single array `mask.dq` (uint, bit flags); populates `dq` in `dq_init` (first step). Dead, telegraph, hot etc. pixels; DQ=0 good.
- Not every flag > 0 is bad (many informational); user decides. See working_with_asdf for flag meanings.
- Browser: render `dq` overlay; flags are bit-combined values (sum of bits).

### DARK (`['dark']`) : DETECTOR, EXPOSURE.TYPE
- `dark.dark_slope` (rate per pixel), `dark.dark_slope_error`, `dark.dq`. Subtracted per pixel per resultant in `dark_current` step. Built from sigma-clipped stacked darks ("super dark").
- Pre-launch darks are all zero; in-flight will show hot pixels/gradients. Undefined pixels are not subtracted.

### FLAT (`['flat']`) : DETECTOR, OPTICAL_ELEMENT
- `flat.data` (pixel-to-pixel sensitivity, normalised, per filter), `flat.err`, `flat.dq`. Science array is DIVIDED by it in `flatfield`.
- Spectroscopic modes are not flat-fielded; no flat files for them.

### GAIN (`['gain']`) : DETECTOR, EXPOSURE.TYPE
- `gain.data`: 2D, electrons per DN per pixel (e-/DN). Used in ramp fitting variance.
- romanisim note: photom zeropoint includes the gain factor.

### LINEARITY (`['linearity','inverselinearity','integralnonlinearity']`) : DETECTOR
- `lin.coeffs` (polynomial coefficient planes, 6 planes = 5th-order) + `lin.dq`; same layout for inverse. `int_lin.value` = integral nonlinearity LUT: 32 channels x 2048 entries mapping raw DN to corrected.
- Detector: 32 amplifiers, each 128 columns wide (boundaries at `amp*128`).

### PHOTOM (`['photom']`; passed as `'PHOTOM'` in that notebook, lowercase key `ref_files['photom']`) : DETECTOR
- `photom.phot_table[FILTER]` with `photmjsr` (conversion DN/s -> MJy/sr), `uncertainty`, `pixelareasr` (sr); synphot notebook also reads `.wavelength` (micron) and `.effective_area` (m^2) per filter. Filters: F062 F087 F106 F129 F146 F158 F184 F213 (+ grism/prism entries not shown).
- AB zero point recipe from the notebook:
  `flux_jy = photmjsr * pixelareasr * 1e6`  (flux in Jy for 1 DN/s);  `zp_ab = -2.5*log10(flux_jy/3631)`.
- Browser: THE key reference for photometric display (MJy/sr conversion, ZP, filter curves). Effective area curves lack latest empirical corrections (see synphot.md).

### PSF / ePSF (`['epsf']`) : OPTICAL_ELEMENT (+ DETECTOR in notebook example)
- `epsf.psf` shape `(3, 3, 9, 361, 361)` = (defocus, spectral type, detector position, y, x), oversampled x4; `epsf.extended_psf` large stamp. For PSF photometry / morphology.
- Browser (inference): stamps could be shipped as small tiles for PSF display; 361 px at 4x oversample ~ 90 detector pixels.

### READNOISE (`['readnoise']`) : DETECTOR, EXPOSURE.TYPE
- `readnoise.data`: 2D read noise in electrons per pixel; used for expected noise in ramp fitting.

### REFPIX (`['refpix']`) : DETECTOR (+ EXPOSURE.TYPE in notebook example)
- Frequency-dependent coefficients `alpha` (reference output, amp 33), `gamma` (left columns), `zeta` (right columns) for the IRRC algorithm in `refpix` step; removes correlated 1/f noise (~x20 reduction; derived from TVAC1 data).
- Reference pixels: 4-px border on all four sides plus a virtual 33rd amplifier.

### SATURATION (`['saturation']`) : DETECTOR
- `saturation.data` (per-pixel threshold in DN) and `saturation.dq`; `saturation` step sets SATURATED flag (bit 1, value 2) in `groupdq` and flags all later groups of that pixel.

### DISTORTION (`['distortion']`) : DETECTOR, OPTICAL_ELEMENT, EXPOSURE.TYPE
- `dist.coordinate_distortion_transform`: an astropy `CompoundModel` (polynomial/SIP-like) mapping detector pixel -> telescope V2/V3; used by `assign_wcs`.
- Evaluate: `x_corr, y_corr = model(x, y)` on grid `np.mgrid[0:4088:10, 0:4088:10]`; magnitude `np.hypot(dx, dy)` (values not in text).
- Browser (inference): final sky WCS lives in `meta.wcs` (gwcs) of each cal file; this file is only needed to rebuild/validate it. Polynomial distortion is flagged unimplemented in astropy.wcs (warning in time_domain_simulations).

## Browser / JS angle
- Python-only retrieval (needs the `crds` client + server); but outputs are ASDF, readable by a browser ASDF reader if files are mirrored (reference files are not on S3 yet, per notebook).
- Most useful for an imaging explorer: PHOTOM (MJy/sr, ZP, filter curves), AREA (pixel sr), DISTORTION/WCS, MASK (DQ overlay), PSF stamps. (Inference) Use the `meta.photometry` block of the cal file itself (`conversion_megajanskys`, `pixel_area`) rather than fetching from CRDS at runtime.
