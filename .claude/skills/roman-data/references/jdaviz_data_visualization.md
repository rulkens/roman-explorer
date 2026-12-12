# Interactive visualization with jdaviz (blink, WCS link, catalog markers)

**Source:** `notebooks/data_visualization/jdaviz_data_visualization.ipynb` (requirements shared with data_visualization) — https://github.com/spacetelescope/roman_notebooks/blob/main/notebooks/data_visualization/jdaviz_data_visualization.ipynb

## Use it for
- How do I interactively pan/zoom/blink Roman images?
- How do I align two dithered exposures by WCS?
- How do I overlay catalog sources on an image?
- How do I set colormap, stretch and limits programmatically?

## Data
- L2 `_cal.asdf`: `r0100601001001003001_0001_wfi02_f106_cal.asdf` and the dithered `r0100601001001003003_0001_wfi02_f106_cal.asdf` (~150 arcsec offset, ~1360 px shift). Real commissioning data via MAST.
- L4 catalog `r0100601001001003001_0001_wfi02_f106_cat.parquet` (columns used: `ra`, `dec`, `aper04_flux` in nJy).

## Stack
Same file as data_visualization: jdaviz[roman]>=5.1; roman_datamodels>=1.2.0,<1.4; astropy>=8.0.2,<9; gwcs>=1.0.3,<2; mast-aladin v0.1.0; mast-table==1.0.1; matplotlib>=3.9; numpy>=2.5.4; s3fs; astroquery fork.

## Recipe
1. Show viewer: `jd.show('inline')` or `jd.show('sidecar:split-bottom')` (recommended on Nexus).
2. Load: `jd.load(position_1, data_label='POS1', format='Image')`; extra arrays: `extension=['data', 'dq']`.
3. Style: `plot_options = jd.plugins['Plot Options']`; `.layer='POS1'`, `.image_colormap='Viridis'`, `.stretch_function='arcsinh'`, `.stretch_vmin=0.8`, `.stretch_vmax=15` (DN/s).
4. Blink: `jd.viewers['Image'].blink_once()` (key `b` in UI).
5. Zoom: `plot_options.zoom_center_x/y`, `.zoom_radius = 500` (pixels).
6. Link by sky: `orientation = jd.plugins['Orientation']; orientation.align_by = 'WCS'`; then zoom in degrees (`zoom_radius = 0.005`).
7. Pixel to sky: `ra, dec = wcs1(1636, 1415)` (wcs = `position_1.meta.wcs`).
8. Catalog: `abmag = -2.5*np.log10(tab['aper04_flux']) + 31.4`; `bright = np.where(abmag < 15)`; `viewer.add_markers(final_coords, use_skycoord=True, marker_name='My_Markers')`; marker style `{'color':'red','alpha':0.8,'markersize':120,'fill':False}`.
9. Export: `jd.plugins['Export'].export("my_image.png", overwrite=True)`.

## Gotchas
- GWCS is only valid inside its bounding box; outside it (polynomial terms) results are unreliable.
- Changing alignment to WCS resets centre and zoom; reapply (and units switch from pixels to degrees).
- AB mag from nJy: m = -2.5 log10(f_nJy) + 31.4.
- Zoom centre applies to the currently selected layer.
- Needs a Jupyter front end (inline or sidecar); not usable in a plain script.

## Browser / JS angle
- jdaviz itself is Python/Jupyter; does not port. Reusable ideas: blink comparison, WCS-aligned multi-image overlay, catalog markers filtered by AB mag.
- Stretch defaults to copy: arcsinh, limits 0.8 to 15 DN/s for this field (field-specific, inference that other fields need their own limits).
- Catalog overlay needs only ra/dec/aper04_flux from the Parquet; mag cut is one formula.
- Dither alignment in JS needs per-image WCS (see data_visualization note on SIP/TAN prep step).
