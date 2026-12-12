# Filter chart — design (short)

A small, simplified chart of Roman's eight imaging filters on a wavelength axis. One component,
used wherever the app names filters, so a visitor learns what "F158" means by seeing where it sits.

## Intent

**Person and job.** As a visitor looking at Roman coverage, I need to see which filters a skycell or
selection has, and where they sit in wavelength, so that I can pick a colour mix that makes sense
without knowing filter names by heart.

**Why now.** The hover card and the selection panel name filters as bare strings (`F106 F129 F158`)
and the colour channels are three `<select>`s. The owner wants a visual based on Roman's
effective-area plot, simplified, that both places reuse.

## Goals, non-goals, anti-goals

- **Goals:** one SVG component; hover card shows availability only; selection panel toggles filters in or out of
  the colour mix by clicking their bands; any number may be selected (owner ruling: NASA mixes several
  filters per colour).
- **Non-goals:** real throughput curves (no CRDS or PHOTOM data); the spectroscopic elements (G150,
  Prism), which no data here uses; exposure or stretch controls (those come with the float tiles, a
  separate design).
- **Anti-goals:** a chart a person must read like a plot (axes labels, gridlines, units in a legend):
  it is a picker with a sense of place, not a figure.

## Approaches

1. **Inline SVG component, bands as rounded trapezoids from published band edges** (picked). No
   data pipeline, crisp at any size, every band is a real element with hover, focus and click.
2. *Canvas drawing.* Cheaper for many shapes, but eight shapes don't need it, and canvas loses
   per-band focus, hit-testing and accessibility.
3. *Real curves from PHOTOM, exported to JSON by a Python step.* Faithful, but the owner asked for a
   simplified version, and the shape of each curve tells a visitor nothing the band edges don't.

## Design

**Data.** One table of the eight filters: id, band edges in µm, and an approximate peak effective
area (read off the published plot) so heights differ slightly as they do in the original.
`F146` is the wide filter spanning F106–F184.

| id   | edges µm    | peak m² (approx) |
| ---- | ----------- | ---------------- |
| F062 | 0.48–0.76   | 2.3              |
| F087 | 0.76–0.977  | 2.7              |
| F106 | 0.927–1.192 | 2.75             |
| F129 | 1.131–1.454 | 2.8              |
| F158 | 1.380–1.774 | 2.9              |
| F184 | 1.683–2.000 | 2.8              |
| F213 | 1.950–2.300 | 2.8              |
| F146 | 0.927–2.000 | 2.95             |

**Drawing.** x runs 0.45–2.35 µm; one row of tick labels (0.5, 1.0, 1.5, 2.0 µm), no y axis. Each
narrow filter is a filled rounded trapezoid with its id above it. F146 sits behind the others as a
dashed outline with its label at its top right, as in the original plot.

**Each band wears its own colour; the mix colour rides on its check mark** (owner rulings: mode A,
then per-band colours, 2026-12-12). Every band has a fixed colour read off Roman's effective-area plot:
a solid outline in that colour and a translucent fill of it (tokens `--color-filter-<id>`; F062 blue,
F087 green, F106 yellow, F129 orange, F158 red-orange, F184 violet, F213 red, F146 grey with a dashed
outline and a light grey fill), muted for the dark UI: desaturated lines, low-opacity fills, nothing
neon, the plot's hue order kept. Labels take the band colour, adjusted where needed to keep contrast
against the panel. A band the skycell or selection lacks is a dim outline with no fill. In the
selection panel an unselected lit band has a faint fill, a selected one a stronger fill plus a check
mark, so colour is never the only signal. The check-mark chip carries the filter's colour *in the
mix*: selected filters get hues by chromatic order, the shortest selected blue, the longest red, the
rest evenly between. A pure util (`chromaticColors`) maps the sorted selection to one mix colour per
filter; the GPU mix uses the same function. *Alternatives considered:* neutral unselected bands with
the mix hue as the fill (the first cut; it hid where each filter sits in colour), and grouping filters
into R/G/B (NASA Carina style; only three hues), which stays possible later as a recipe preset.

**Hover card (display only).** Lit bands = the hovered skycell's filters; no pointer interaction.
Fits `--panel-width-narrow`.

**Selection panel (picker).** Replaces ChannelPicker and CoverageLine. Lit bands = filters any
selected skycell has; a filter on only some skycells keeps its count in the label (`F146·4`), as the
coverage line does today. Clicking (or Enter/Space on) a lit band toggles it in or out of the mix;
hues re-spread at once. Each band shows its state on hover and focus. The way back is clicking again.
The chart is presentational (available filters and counts, selected filters, colour per selected
filter, `onToggle`); the store shape for the selection belongs to the float-tiles design.

**States.** Hover card: no skycell → chart hidden, hint as today; one filter … eight filters. Selection
panel: one filter selected (its chip white, no hue); none selected (hint to pick one); all eight;
many skycells with partial coverage (counts shown).

**Widths.** 1728 and 400 px; bands are at least 24 px wide as targets at the panel's narrowest. The
three narrow overlapping pairs (F087/F106, F158/F184, F184/F213) overlap in the drawing; hit-testing
takes the band whose centre is nearest the pointer.

## Ground preparation

Three joints the feature needs are braided in elsewhere today; each is its own prep commit, first:

1. **`coverageLabel`**: the partial-coverage label (`F146·4`) is computed inline in `CoverageLine`, which this
   feature deletes. Extract it to `utils/selection/`.
2. **`spreadRgb`**: "spread three channels over the present filters" is inline in `defaultRgb`; the interim
   bridge from the R/G/B override needs the same rule.
3. **`toggleSkycell` → `toggleMember`**: a generic list toggle under a skycell name; the bridge reuses it.

Everything else is growth (new folders `utils/filters/`, `components/FilterChart/`). The colour slice stays
as is until float-tiles replaces the R/G/B override with a set of filters; until then a thin, lossy bridge
in `AreaPanelContainer` maps between the two.

## Left to the builder

File layout per the component rules (`create-component`); where the filter table lives (a constants
file both the chart and `PREFERRED_RGB` can read); exact paddings and type sizes from the tokens.
