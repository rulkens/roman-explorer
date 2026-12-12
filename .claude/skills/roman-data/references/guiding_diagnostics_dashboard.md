# guiding_diagnostics_dashboard

**Source:** `notebooks/guiding_diagnostics_dashboard/guiding_diagnostics_dashboard.ipynb` (+ `guiding_tool.py`, 3,370 lines) — https://github.com/spacetelescope/roman_notebooks/blob/main/notebooks/guiding_diagnostics_dashboard/guiding_diagnostics_dashboard.ipynb

**Use it for:**
- How good was telescope guiding / jitter during a given visit or exposure?
- How do I get Roman engineering telemetry (FACE NEA, centroids) from MAST by time window?
- How do I query MAST visit/exposure metadata (`MastMissions.query_criteria`) by `visit_id`?
- How do I view guide-star windows (16x16 px tracking windows) as a detector-layout grid or movie?
- How do I build an interactive Bokeh + ipywidgets dashboard in a notebook?
- Is an exposure affected by reaction-wheel zero-crossings or late settling (inertial hold)?

## Data
- Real on-orbit engineering/metadata, not images of the sky. Visit ID example `0100701001001002`.
- MAST visit/exposure metadata via astroquery `MastMissions(mission="roman")`:
  ```python
  mission.query_criteria(visit_id=visit_id, detector="WFI01", limit=1000, offset=0,
      select_cols=["visit_start_time","exposure_start_time","exposure_end_time",
                   "ma_table_number","ma_table_name","optical_element"])
  ```
- Engineering telemetry (mnemonics) via REST: `https://mast.stsci.edu/edp/api/v0.1/mnemonics/spa/roman/data` with params `mnemonic, s_time, e_time, result_format=csv`; `Authorization: token <MAST_API_TOKEN>` header, token from `.env` (python-dotenv). Example mnemonic named: `WFIF_FAC_ATT_SOL_QUALITY`.
- Product files per exposure found with `mission.query_criteria(fileSetName=file_set)` + `get_product_list`; pick by suffix and open with `rdm.open(mission.read_product(name))`: `_gw.asdf` (guide windows: tracking and acquisition pixels), `_face.asdf` (FACE estimates), science file.
- Optional offline inputs: telemetry CSV (needs `visit_id` column for multi-visit), timing JSON (needs per-exposure `guide_stars`), local dir of `*_gw.asdf`.
- CRDS MA-table reference for resultant timing.
- Outputs: CSV (telemetry, inertial-hold report), JSON (visit/exposure timing), GW/FACE ASDF copies, GW movie.

## Stack
roman_datamodels>=1.2.0,<1.4, numpy>=2.5.4, pandas>=3.0.3, asdf>=6.0,<7, astropy>=8.0.2,<9, astroquery fork `git+https://github.com/snbianco/astroquery.git@2026.3`, bokeh>=3.9.0, ipywidgets>=8.1.0, ipython>=8, python-dotenv, pyerfa, crds>=14.0.6, pillow>=11.0, imageio-ffmpeg. The notebook says pillow 10.1+ and imageio-ffmpeg are only for movie export.

## Recipe
1. `from bokeh.io import output_notebook; import guiding_tool; output_notebook()`.
2. `dashboard = guiding_tool.create_dashboard(); display(dashboard)` (the notebook is just these two cells; logic is in `guiding_tool.py`).
3. User enters comma-separated visit IDs (no wildcards); tool queries exposures (paged, limit 1000) and telemetry.
4. NEA tab: FACE delta/epsilon (radians -> mas) vs time, shaded spacecraft modes, RW zero-crossing lines.
5. Jitter tab: centroid X = `H_COORD + GW_H_CENTER`, Y = `-(V_COORD + GW_V_CENTER)`; mas = px * ~110 mas/px; centred on per-exposure mean; 1-sigma ellipse from covariance eigenvalues (legend: semi-axes, PA mod 180).
6. Guide Windows tab: "Load guide windows" fetches `_gw.asdf` per exposure (can take minutes), grid matching focal plane, red cross at telemetry centroid.
7. Inertial-hold report: per-exposure `ih_seconds`; more than 60 s suspicious.
8. Export tab / movie: Pillow frames + imageio-ffmpeg, default 5 FPS.

## Visualisation
- Bokeh figures with pan/zoom/hover; `CrosshairTool(dimensions="height", line_color="gray", line_alpha=0.7)`; `Category20` colours per detector; `js_link` for legend visibility.
- Spacecraft-mode shading: red = SLEW, orange = SETTLE, green = inertial hold; dashed red lines = RW zero-crossings.
- Guide windows: detector-layout 3x6 grid (`GW_GRID`), signal minus pedestal, inverted grayscale `Greys256[::-1]`, one shared `astropy.visualization.ZScaleInterval().get_limits(pixels)` across all windows (`high = max(high, low+1)`); axes centred (`Range1d(-cols/2, cols/2)`), no toolbar.
- Movie: fixed grayscale DN range across frames, frame time labels, centroid cross (skipped for pseudo guide stars labelled "(pseudo)").
- Imaging tracking windows 16x16 px; spectroscopic windows 128x32 px (ACQ2) aligned to dispersion.

## Gotchas
- Header disclaimer: "This tool was developed using AI." Updated 2026 November.
- Needs MAST auth token for some queries (env file); astroquery sessions are not thread-safe (code uses a lock / one `MastMissions` per thread).
- Guide window download can take several minutes for long visits.
- Initial offsets use first nonzero FACE values at/after first SLEW block, not post-slew settled values.
- ACS delta/epsilon axes are approximately anti-parallel to science -Y / -X; origin at WFI_CEN.
- Pixel scale 110 mas/px is approximate; pseudo guide stars (IDs starting `PGS`) are excluded from detector jitter.
- Older timing JSONs lack `guide_stars` and cannot offer detector jitter.
- Telemetry bad-quality FACE samples are counted/rejected, not interpolated.
- Not an imaging notebook; astroquery is the same pinned fork as other notebooks.

## Browser / JS angle
- Mostly out of scope for an imaging explorer (inference). It is a mission-ops diagnostic, needs an MAST token, and relies on Python telemetry APIs.
- Possibly relevant: (a) `MastMissions.query_criteria` field names (`visit_id`, `fileSetName`, `detector`, `optical_element`, `exposure_start_time`) hint at what the MAST Roman search API accepts, usable from a Python prep step to build an index; (b) guide windows are tiny (16x16) ASDF cubes, trivial to render in the browser with ZScale + inverted grey if a "guiding quality" overlay were ever wanted.
- ZScale interval is a cheap, portable stretch (inference: also a good default for L2 DN/s previews).
- A Bokeh/ipywidgets dashboard does not port; any JS equivalent would be a rewrite on top of pre-exported CSV/JSON.
