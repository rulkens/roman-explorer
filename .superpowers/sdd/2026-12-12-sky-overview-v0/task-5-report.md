# Task 5 report: area panel

Status: done. New: colorSlice (override + opacity 0.8), utils/selection/{coverageByFilter,typicalExposure,formatExposure,programIds}, utils/color/{defaultRgb,resolveRgb,rgb.constants} (separate folder to keep utils/selection <= 12 entries), AreaPanel + CoverageLine/ChannelPicker/OpacitySlider, AreaPanelContainer; additive edits to store.ts and App.tsx. Tests for every util.
Merge note: container marks `state.skycells.status === 'tooWide'` with `// merge: becomes state.skycells.area.status`.
Panel sits top-right below the select-tool button. Close is a ghost Button "Close" (no close icon in shared). Mosaic line left for Task 6. No screenshots; visual check left to Task 8.
Choices: coverage shows every filter, `·count` only when partial; even-count median averages the middle two.
