# RTVT: Roman Target Visibility Tool (Sun-angle windows, CVZ)

**Source:** `notebooks/target_visibility_tool/roman_target_visibility_tool.ipynb` (+ `rtvt_standalone.py`) — https://github.com/spacetelescope/roman_notebooks/blob/main/notebooks/target_visibility_tool/roman_target_visibility_tool.ipynb

## Use it for
- When during the year can Roman observe target X (RA/Dec or name)?
- What fraction of the year is each sky position visible; where is the continuous viewing zone (CVZ)?
- What is the Sun-target separation over time, and why does a target leave the window?
- Compare observable windows of several targets (Gantt chart).

## Data
- No archive data. Pure geometry: target ICRS position, Sun position from `astropy.coordinates.get_body('Sun', times)`.
- Default interval: 365 days sampled daily from 2027-01-01 (final sample = start + 364 d); all-sky grid step 10 deg.
- Name resolution via an online service; `M31` / `Andromeda` have a local fallback.
- Output: HTML report + CSV dir (`run_parameters.csv`, `selected_targets.csv`, `observable_windows.csv`, `sampled_visibility.csv`).

## Stack
astropy>=8.0.2,<9; ipykernel>=6; ipympl>=0.10.0; ipython>=8; ipywidgets>=8.1.0; matplotlib>=3.9; numpy>=2.5.4; pandas>=3.0.3. Logic adapted from `mgennaro/roman_visibility`. Streamlit demo: https://rtvt-demo.streamlit.app/

## Recipe
1. Launch: `%matplotlib widget`; `viewer = rtvt_standalone.launch_interactive_sky_gantt_with_controls(grid_step_deg=10, start_time="2027-01-01")`.
2. Core rule (from `rtvt_standalone.py`): visible when Sun separation is in [54, 126] deg (`SUN_ANGLE_MIN_DEG = 54.0`, `SUN_ANGLE_MAX_DEG = 126.0`, i.e. 90 +/- 36).
3. All-sky map: `separation = sun_coord[:, None].separation(sky_points[None, :])`; `good = (sep >= 54 deg) & (sep <= 126 deg)`; `vis_frac = mean(good, axis=0)` on a RA 0..360 x Dec -90..90 grid (function `compute_all_sky_visibility_grid`).
4. Windows: `find_observable_runs(mask)` groups consecutive visible days; `summarize_windows`.
5. CVZ: `check_cvz_status(df, good_angle_threshold=0.99)` (visible >= 99% of the 365 days).
6. Class API: `VisibilityCalculator(targets, interval_start_time=..., interval_duration_days=..., interval_sampling_days=...)`; `.compute_and_display()` (also computes roll/PA via `get_roll_pa_sunang`).
7. Coordinates: equatorial, Galactic, ecliptic (`skycoord_from_lon_lat`); internally ICRS targets with ecliptic-frame roll geometry.

## Gotchas
- Fixed-position targets only (no moving targets in this tool).
- Sampling is daily: windows are day-resolution.
- Sun position uses astropy's built-in ephemeris; accuracy not discussed.
- Name search needs network (except M31/Andromeda).
- Report writes files to the working directory.
- Constants are for the Sun-angle constraint only; other scheduling constraints (roll, slew) not covered in the notebook.

## Browser / JS angle
- Directly portable: needs only a low-precision Sun ephemeris (ecliptic longitude from day-of-year or a small Meeus series; inference) and the angular separation formula between Sun and target unit vectors. No Python needed.
- Daily 365-sample loop over a 10 deg grid (about 36 x 19 points) is trivial in TS; a useful overlay on a sky browser: "visible now / window dates / CVZ".
- Compare against astropy output at a few test points before shipping; 0.1 deg errors could flip day boundaries at the 54/126 edges (inference).
- Roll angle calculation lives in the .py and is not described in the notebook; read `get_roll_pa_sunang` if needed.
