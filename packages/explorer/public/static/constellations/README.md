# Constellation figures

Stick figures and names for the debug "Constellations" layer.

- **Upstream:** d3-celestial by Olaf Frohn, <https://github.com/ofrohn/d3-celestial>, BSD-3-Clause (see `LICENSE`).
- **Commit:** `7e720a3de062059d4c5400a379146a601d9010e0`, fetched 2026-12-12.
- `constellations.lines.json`: from `data/constellations.lines.json`, trimmed to `{ id: [[ [ra, dec], … ], …] }`.
  RA is upstream's -180..180 degrees; the layer converts it to 0..360.
- `constellations.names.json`: from `data/constellations.json`, trimmed to `{ id: { name, position: [ra, dec] } }`
  (the label position, same RA convention).

Both are committed by hand; nothing generates them.
