# Sky overview v0 — design

Status: draft for approval · 2026-12-12 · rulings: [grill session](../../grill-sessions/product-direction-2026-12-12.md)

## Intent

The smallest thing worth looking at: the whole sky, with every Roman skycell outlined; click one and see what Roman took there. No ASDF parsing and no pipeline yet. We look at it, then design the composites.

## What you see

```
┌───────────────────────────────────────────────┬ skycell 142p27x59y40 ───────┐
│                                               │ program 1020 · Backgrounds  │
│   real sky backdrop (DSS colour / 2MASS)      │ 7 filters · 807 s each      │
│   + Roman skycells outlined, colour by program│ [F062][F087][F106][F129]…   │ ← MAST preview PNGs
│   zoom: all-sky → arcsec                      │ quick colour  R[F158] G[F129] B[F106]
│                                               │ [ combined 1080px preview ] │
└───────────────────────────────────────────────┴─────────────────────────────┘
```

- Hover a skycell: name + program. Click: side panel.
- Quick colour = three MAST preview PNGs (already stretched, 8-bit) stacked into R/G/B on a canvas. A first taste of compositing, with no Roman data parsing.
- Stretch goal: lay the quick-colour image on the sky at the skycell's corners (Aladin image overlay), if the API supports it.

## Approaches considered

| | Sky view | Trade-off | |
|---|---|---|---|
| A | **Aladin Lite v3** (CDS, LGPL-3.0) | Real sky backdrop, polygon overlays, click events, zoom to arcsec, all in one npm package. Cost: a big dependency we don't own | **Picked** |
| B | Own canvas map (d3-geo, ISC) | Small, ours. Cost: no sky backdrop or deep zoom without building them | Dropped |
| C | Skymap's WebGPU renderer | Our renderer. Cost: heavy coupling before we know what we want | Dropped |

## Repo shape

npm workspaces, mirroring skymap (`packages/*`, `type: module`, Node ≥ 24, `@roman-explorer/*` private packages consumed as TS source).

```
package.json            workspaces + scripts: dev, build, typecheck, test, build-index
tsconfig.base.json
packages/
  explorer/   @roman-explorer/explorer   Vite + React + TS app (skymap's versions)
  index/      @roman-explorer/index      node (tsx): data/mast/inventory.jsonl → explorer/public/data/skycells.json
scripts/mast_inventory.py                the crawl, kept as is for now (it works)
```

## Data: `skycells.json`

Built from the crawl (`data/mast/inventory.jsonl`, L3 rows only). One entry per skycell:

```ts
type Skycell = {
  name: string;                        // "142p27x59y40"
  corners: [number, number][];         // ICRS degrees, from s_region
  programs: { id: number; title: string }[];
  filters: {
    filter: string;                    // "F158"
    fileSetName: string;               // longest exposure among visits
    program: number;
    exposureTime: number;
  }[];
};
```

- Preview URL: `https://stpubdata.s3.us-east-1.amazonaws.com/roman/public/<program>/L3/<fileSetName>_preview.png` (CORS `*`, verified).
- Generated, not committed (gitignored) while v0 is local only.

## Conventions

Skymap's code conventions: `type` aliases, no barrels, comments explain why. Not its enforcement machinery.

## Non-goals

ASDF reading, mosaics, pyramids, remix, deployment, the skymap integration. They come after we've looked at v0. Recon for them is parked in [2026-12-12-browser-galaxy-cutouts-design.md](2026-12-12-browser-galaxy-cutouts-design.md).

## Left to the builder

- Footprint rendering at ~10–20k polygons: if slow when zoomed out, merge per visit or draw centres at low zoom.
- Colour per program: any distinct palette.
- Which sky backdrop is the default.
