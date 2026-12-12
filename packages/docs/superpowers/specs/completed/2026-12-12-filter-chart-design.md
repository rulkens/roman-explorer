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

- **Goals:** one SVG component; hover card shows availability and colours the bands in the mix; in the selection panel each band opens a
  menu that sets its filter's part in the image (Auto, Off or a hue); any number may be in the mix (owner ruling:
  NASA mixes several filters per colour).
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

**Colour means "in the mix"** (owner rulings, 2026-12-12). A band wears its own colour only when its
filter is used in the output image; every other lit band is grey (grey line, faint grey fill), and a
band the skycell or selection lacks is a dim outline with no fill. The own colours are read off Roman's
effective-area plot and muted for the dark UI (tokens `--color-filter-<id>`; F062 blue, F087 green,
F106 yellow, F129 orange, F158 red-orange, F184 violet, F213 red, F146 grey with a dashed outline):
desaturated lines, low-opacity fills, nothing neon, the plot's hue order kept. Labels follow their
band (own colour or grey), adjusted where needed to keep contrast against the panel. Colour is never
the only signal: coloured and grey bands differ in lightness, and each panel target's accessible name
carries its choice (`F158, Auto`). There are no check marks on bands. The colour each filter gets in the
output image is its automatic hue from a pure util (`chromaticColors`: the shortest in the mix blue, the
longest red, the rest evenly between) unless the person picks another; the bands never show it, the colour
menu and a legend under the chart do. *Alternatives considered:* neutral bands with
the mix hue as the fill (the first cut; it hid where each filter sits in colour), own colours on every
lit band with a check-mark chip in the mix hue (the second cut; too busy), and grouping filters into
R/G/B (NASA Carina style; only three hues), which stays possible later as a recipe preset.

**Hover card (display only).** Lit bands = the hovered skycell's filters, coloured where the mix
this cell is coloured with uses them; no pointer interaction.
Fits `--panel-width-narrow`.

**Selection panel (picker).** Replaces ChannelPicker and CoverageLine. Lit bands = filters any
selected skycell has; a filter on only some skycells keeps its count in the label (`F146·4`), as the
coverage line does today. Clicking (or Enter/Space on) a lit band opens a popover listbox for
that filter's image colour: Auto (its automatic hue, the default), Off (out of the mix), and six hues. A band
outside the mix has Off selected, so picking Auto or a hue adds it. Picking re-colours the mosaic and the
legend at once; the band only turns coloured or grey. Escape closes the menu and returns focus to the band;
the way back is picking again. The chart is presentational (available filters and counts, the mix, `onPick`).

**The mix (owner rulings, 2026-12-12, second set).** The colour slice holds the mix: its filters, each
with an optional picked colour (absent = automatic), or nothing picked yet. Nothing picked: each area shows
its default (F106/F129/F158 when it has all three, otherwise its shortest, middle and longest filters). A
picked mix shows, per area, only the filters that area has; when none remain the mix is empty (hint, no
mosaic). No limit on the number of filters. The mosaic composes one layer per mix filter: the weighted sum of
the grey previews, white-balanced per channel. It is an interim CPU step that the float-tiles GPU mix replaces.

**States.** Hover card: no skycell → chart hidden, hint as today; one filter … eight filters. Selection
panel: one filter in the mix (one coloured band); none in the mix (hint to add one, no mosaic); all eight;
many skycells with partial coverage (counts shown).

**Widths.** 1728 and 400 px; bands are at least 24 px wide as targets at the panel's narrowest. The
three narrow overlapping pairs (F087/F106, F158/F184, F184/F213) overlap in the drawing; hit-testing
takes the band whose centre is nearest the pointer.

## Ground preparation

Three joints the feature needs are braided in elsewhere today; each is its own prep commit, first:

1. **`coverageLabel`**: the partial-coverage label (`F146·4`) is computed inline in `CoverageLine`, which this
   feature deletes. Extract it to `utils/selection/`.
2. **`spreadRgb`**: "spread three channels over the present filters" was inline in `defaultRgb`. The bridge
   that needed it is gone with the mix; the rule lives on in `defaultMix`.
3. **`toggleSkycell` → `toggleMember`**: a generic list toggle under a skycell name. Its one caller is
   `selectionAfterClick`; the generic name stays.

Everything else is growth (new folders `utils/filters/`, `components/FilterChart/`). A thin, lossy bridge
in `AreaPanelContainer` first mapped the R/G/B override onto the chart; the owner's second set of rulings
replaces it on this branch with the mix in the colour slice and an N-layer mosaic (plan Tasks 11–14, with
their own ground note).

## Left to the builder

File layout per the component rules (`create-component`); where the filter table lives (a constants
file both the chart and `DEFAULT_MIX_FILTERS` can read); exact paddings and type sizes from the tokens.
