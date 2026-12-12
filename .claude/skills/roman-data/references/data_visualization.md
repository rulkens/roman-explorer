# Data visualization with matplotlib (stretch, DQ, WCS overlay)

**Source:** `notebooks/data_visualization/data_visualization.ipynb` — https://github.com/spacetelescope/roman_notebooks/blob/main/notebooks/data_visualization/data_visualization.ipynb

## Use it for
- How do I display a Roman L2 image with a sensible stretch?
- How do I show the DQ (bad-pixel) map?
- How do I draw RA/Dec grid and N/E compass on a detector image?
- How do I zoom to a pixel region?

## Data
- L2 `_cal.asdf` calibrated rate image (DN/s), real commissioning data `r0100601001001003001_0001_wfi02_f106_cal.asdf`, streamed from MAST.
- One L2 file = one detector; a full WFI exposure = 18 L2 files.

## Stack
roman_datamodels>=1.2.0,<1.4; rad>=1.2.1,<1.3; astropy>=8.0.2,<9; asdf-astropy>=0.11.0; gwcs>=1.0.3,<2; s3fs>=2026.4.0; astroquery (snbianco fork @2026.3); jdaviz[roman]>=5.1; matplotlib>=3.9; numpy>=2.5.4; mast-aladin v0.1.0 (git); mast-table==1.0.1. (Requirements file is shared with the jdaviz notebook.)

## Recipe
1. Load: `af = missions.get_product(l2_file); file = rdm.open(af).copy()`
2. Stretch: `norm = simple_norm(file.data, 'asinh', percent=95)` (central 95% of values; tune with a histogram).
3. Show: `ax.imshow(file.data, norm=norm, origin='lower')`; zoom with `xlim=(3000, 3500), ylim=(3000, 3500)`.
4. DQ: `ax.imshow(np.bool(file.dq), origin='lower', cmap='binary_r')` (nonzero = flagged).
5. Sky axes: `wcs = WCS(file.meta.wcs.to_fits_sip())`; `plt.subplots(subplot_kw={'projection': wcs})`; `ra, dec = ax.coords['ra'], ax.coords['dec']`.
6. Compass: step 10 arcsec from centre, `wcs.all_pix2world(x0, y0, 0)`, `wcs.all_world2pix(ra0, dec0 + step, 0)`; East step is `step / cos(dec)`.
7. Interactive: `%matplotlib widget`.

## Gotchas
- GWCS must be converted to a FITS SIP approximation (`to_fits_sip()`) for astropy WCSAxes; it is an approximation of the true GWCS.
- Sky axes may be rotated vs image axes (roll angle), so label by RA/Dec and draw N/E arrows.
- `origin='lower'`: y increases upward; axes are science X/Y pixels.
- Not every DQ flag is bad for analysis; see working_with_asdf for decoding.
- `all_pix2world(..., 0)` = 0-based pixels, consistent with Roman's 0-indexed products.

## Browser / JS angle
- Stretch: asinh over a percentile range is the notebook's default; `simple_norm('asinh', percent=95)` clips symmetric about the median (exact astropy formula not shown, inference). Port as percentile clip + asinh in a shader or LUT.
- For linear it uses percent=99 (working_with_asdf), and jdaviz used arcsinh with fixed limits 0.8 to 15 DN/s.
- Display with y flipped (origin lower) when drawing arrays row 0 at top.
- DQ overlay: trivial `dq !== 0` mask texture.
- WCS: `to_fits_sip()` shows GWCS can be reduced to FITS TAN-SIP; a Python prep step could emit SIP coefficients (or a plain TAN) per detector for JS to use (inference). N/E compass math ports directly.
