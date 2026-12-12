# Browser galaxy cutouts from public Roman data — design

Status: parked. Recon notes for the pipeline phase, after sky overview v0 · 2026-12-12

## Intent

- Pick a galaxy Roman has imaged; see a 3-colour Roman image of it in the browser.
- Export that image with exact sky placement, so skymap (equatorial world frame) can put it on the sky.
- Browser-first: the browser reads Roman's public files straight from S3. No server compute.

Success = open the app, pick **NGC 2862**, get an RGB image in under a minute on a fast connection, export `ngc2862.webp` + `ngc2862.json`, and the JSON alone is enough to place the image in skymap.

## Facts this design rests on (verified 2026-12-12)

| Fact | Consequence |
|---|---|
| Public L3 skycell coadds on S3, `https://stpubdata.s3.us-east-1.amazonaws.com/roman/public/<program>/L3/<fileSetName>_coadd.asdf`, CORS `*`, Range → 206 | Browser reads bytes directly, no proxy |
| MAST search API fails CORS preflight | Search runs offline, in a node index builder; the app ships a static index |
| Coadd = YAML header (63–250 KB) then binary blocks; `roman.data` is block 0: float32 5000×5000, `lz4` | Two reads: header, then block 0 |
| lz4 block is chunked: `[u32 BE compressed length][lz4 block]…`, chunks ≈ 4 MB uncompressed | Chunks decode independently, so we can fetch only some rows |
| Block 0 sizes: 30 MB (shallow, program 1006) to 100 MB (deep, program 1020: sky noise barely compresses) | Fetching whole blocks for NGC 2862 (4 skycells × 3 filters) ≈ 1.2 GB, so fetch rows instead |
| Skycell WCS is `gwcs/fitswcs_imaging`: `crpix`, `crval`, `cdelt` (1.5278e-5° = 0.055″/px), `pc = [[-1,0],[0,1]]`, gnomonic | Plain TAN WCS, read from YAML, ~20 lines of math. No general GWCS |
| Neighbouring skycells share `crval` (one projection region) and differ only in `crpix` | Stitching = copy arrays at integer offsets, no resampling |
| One coadd per visit × skycell × filter (`r01020_p_v04003001005001_142p27x59y40_f158`) | Pick one visit per filter (longest exposure) |
| GLADE ∩ HyperLEDA D25 cross-match on 455k of 918k records: 5,387 skycells hold a catalogued galaxy | Best targets: NGC 2862 (2.6′, 7 filters, ~800 s), NGC 7145 (3.0′, 7 filters), NGC 3213, IC 5128 (all program 1020) |

## Goals

- Static index of L3 skycells + the catalogued galaxies inside them.
- Minimal ASDF reader for L3 coadds: header, block 0, row-range fetch, lz4 decode.
- Cutout around a galaxy, stitched across skycells of one projection region.
- RGB composite: one filter per channel, asinh stretch, live controls.
- Export: WebP + JSON sidecar (exact TAN WCS + simple centre/scale/rotation).

## Non-goals (v1)

- L1/L2 exposures (GWCS with distortion), grism/prism spectra.
- Stacking visits (same pixel grid, so cheap later: weighted mean with `roman.weight`).
- Stitching across projection regions (needs resampling).
- A live-search proxy (Cloudflare Worker); deployment; the skymap-side loader.
- PSF matching between filters.

## Anti-goals

- **A general ASDF or GWCS library.** Read what L3 coadds use; anything else (other compression, other WCS tag, other dtype) throws a named error.
- **Resampling pixels.** Output stays on the native skycell grid, so the WCS is exact.
- **Server compute or a Python step in the user's path.** Python stays recon-only.

## Approaches considered

| | Approach | Trade-off | |
|---|---|---|---|
| A | **TS ASDF reader in the browser** + static index from a node script | One language; reads exactly what L3 needs. Cost: own lz4/YAML/WCS code (~400 lines + tests); breaks if STScI changes the layout (fails loudly) | **Picked** |
| B | Python prep (asdf, roman_datamodels, astropy) → PNG + WCS JSON; browser only shows | Official libs, robust. Cost: two stacks; every new galaxy needs a prep run; not browser-first | Dropped |
| C | Pyodide running asdf/astropy in the browser | Official libs in browser. Cost: 30–50 MB runtime, asdf-astropy/gwcs wheels unproven, slow | Dropped |

Why A: recon removed the big unknown. Coadd WCS is plain TAN, not GWCS chains. That leaves a small, testable reader. *My call; the user stated browser-first.*

## Repo shape: npm workspaces monorepo

Mirrors skymap: root `workspaces: ["packages/*"]`, `type: module`, Node ≥ 24, private `@roman-explorer/*` packages consumed as TS source (no per-package build).

```
package.json                 workspaces, shared scripts (dev, test, typecheck, build-index)
tsconfig.base.json
packages/
  asdf/        @roman-explorer/asdf      generic: header + block reader, lz4 chunks, ByteSource
  roman/       @roman-explorer/roman     Roman-specific: skycell WCS, product URLs, cutout, stitch, export contract
  explorer/    @roman-explorer/explorer  Vite + React app
  index/       @roman-explorer/index     node CLI: MAST → skycells.json + galaxies.json
scripts/mast_inventory.py    recon; deleted once packages/index lands
```

- Code conventions from skymap: `type` aliases (no `interface`), no barrels, comments explain why within a budget. Not its enforcement machinery (convention tests, move-files). *My call.*
- Generated `skycells.json` + `galaxies.json` are **committed**, so a fresh clone runs without the raw catalogs. GLADE (VizieR VII/281) and HyperLEDA are public; derived subsets ship with attribution in `ATTRIBUTIONS.md`. `packages/index` README says how to fetch the raw inputs. *My call.*
- `asdf` knows nothing about Roman, so skymap could reuse it.
- `roman` runs in browser and node (no DOM), so `index` and `explorer` share URL and WCS code.
- Stack: TS, Vite, React, Vitest, `tsx` for node scripts (skymap's versions).
- *My call:* 4 packages, not more; WCS lives in `roman` until a second user appears.

## Data flow

```
packages/index (node, offline)
  MAST search (paged, resumable) → L3 rows
  + GLADE positions + HyperLEDA D25/PA (path to skymap/data/raw, configurable)
  → packages/explorer/public/index/skycells.json   (skycell → centre, corners, per filter: best visit, program, exptime)
  → packages/explorer/public/index/galaxies.json   (name, pgc, ra, dec, d25, pa, axisRatio, skycells[])

packages/explorer (browser)
  galaxy list ─pick─▶ cutout box = k × D25 around (ra, dec)
            ─▶ skycells overlapping box (same projection region)
            ─▶ per filter × skycell, in a Web Worker:
                 header   Range 0..N (grow until first block magic) → YAML → WCS + block 0 offset
                 chunks   walk u32 lengths (tiny Ranges) → fetch only chunks covering needed rows → lz4 decode
                 crop     keep cutout rows/cols, drop the rest
            ─▶ stitch per filter (integer crpix offsets) ─▶ RGB + asinh ─▶ canvas ─▶ export
```

## Package contracts (types only, not implementation)

```ts
// @roman-explorer/asdf
type ByteSource = { size(): Promise<number>; read(offset: number, length: number): Promise<Uint8Array> };
type AsdfHeader = { tree: unknown; firstBlockOffset: number };
type BlockHeader = { offset: number; dataOffset: number; compression: 'lz4' | 'none'; usedSize: number; dataSize: number };
type Lz4Chunk = { offset: number; compressedLength: number }; // offset of the chunk's own length prefix
```

```ts
// @roman-explorer/roman
type TanWcs = { crpix: [number, number]; crval: [number, number]; cdelt: [number, number]; pc: [[number, number], [number, number]] };
type SkycellRef = { name: string; projectionKey: string; centre: [number, number]; corners: [number, number][] };
type FilterProduct = { filter: string; fileSetName: string; program: number; exposureTime: number };
type CutoutExport = {
  format: 'roman-explorer/cutout@1';
  target: { name: string; pgc?: number };
  image: string;                       // sibling file name
  width: number; height: number;
  centre: { raDeg: number; decDeg: number };
  pixelScaleArcsec: number;
  rotationDeg: number;                 // image +y from north, through east
  wcs: { ctype: ['RA---TAN', 'DEC--TAN']; crval: [number, number]; crpix: [number, number]; cd: [[number, number], [number, number]] };
  channels: { r: string; g: string; b: string };
  stretch: { kind: 'asinh'; softening: number; black: [number, number, number]; scale: [number, number, number] };
  sources: { fileSetName: string; program: number; exposureTime: number }[];
  credit: string;                      // "NASA / STScI, Roman Space Telescope, program 1020"
};
```

- Cutout WCS = skycell WCS with `crpix` shifted by the crop origin (and flipped for image-row order). Exact, no fitting.
- `rotationDeg` = local north angle at the cutout centre (≠ 0 away from `crval`).

### Export conventions (*my calls*)

- `cutout@1` is a new format. Skymap has no Roman loader yet; its famous-galaxy thumbnails use catalog geometry + a `FamousCalibration`, which doesn't fit a WCS-placed image. The skymap loader is later work.
- **`wcs` is authoritative**; `centre`, `pixelScaleArcsec`, `rotationDeg` are derived from it for convenience.
- Coordinates: ICRS degrees (skymap's world frame is equatorial).
- Image row 0 = top. The `wcs` uses FITS conventions: `crpix` 1-based, `cd` signed for top-down rows. Kept in skycell orientation (no resampling); `rotationDeg` = angle of image +y from north, positive through east.
- Pixel origin of the source gwcs (0- vs 1-based `crpix`; bounding box is −0.5…4999.5) is pinned by the astropy reference test, not by reading.

### Stretch and units (*my calls*)

- `roman.data` in L3 coadds is surface brightness (MJy/sr), so channels compare without exposure scaling. The builder confirms from `meta`.
- Defaults per channel: `black` = sigma-clipped sky median of the cutout; `scale` = 99.5th percentile inside the galaxy ellipse (D25, PA, axis ratio).
- The WebP is a baked 8-bit image. `stretch` is recorded for provenance, not for reproduction. Exporting linear data is a non-goal.

### Limits (*my calls*)

- Cutout side capped at 4096 px (≈ 3.75′). Size slider 0.5–2 × D25. NGC 2862 at the default 1.5 × D25 is 4250 px, so it is clamped.
- Download budget: NGC 2862, 3 filters, rows only ≈ 300–400 MB. The progress line shows it.
- Cutout box crosses a projection-region boundary: crop to the region holding the galaxy centre; the index flags such galaxies; the UI shows a note.
- Browsers: Chromium and Firefox. WebP via `canvas.toBlob` (quality 0.92), PNG fallback where WebP encode is missing (Safari).
- Cache API: no budget of our own in v1. A "clear cache" button; the browser evicts.

## UI (explorer)

```
┌ galaxies (search, sort by D25) ┐┌ image ───────────────────────────┐
│ NGC 7145   3.0′  7 filters     ││                                  │
│ NGC 2862   2.6′  7 filters  ◀  ││      [RGB canvas, pan/zoom]      │
│ NGC 3213   1.1′  7 filters     ││                                  │
│ …                              │└──────────────────────────────────┘
└────────────────────────────────┘ R [F158▾] G [F129▾] B [F106▾]  size [1.5×D25]
                                   softening ─●─  black ─●─  per-channel ─●─
                                   progress: F158 2/4 skycells, 61 MB   [Export]
```

- Default channels: three spread filters from those available (prefer F158/F129/F106). *My call.*
- Progress shows bytes, because downloads are the slow part.

## Caching and memory

- Cache API keyed by `fileSetName#chunkIndex` (compressed bytes); header + chunk table cached as JSON. *My call:* browser HTTP cache does not reliably keep Range responses.
- Worker returns only cropped Float32Arrays; full 100 MB arrays never reach the main thread.

## Testing (what can break)

- lz4 chunk decode against a real chunk fixture (one chunk ≈ 4 MB: commit a small re-encoded fixture, not a real one).
- YAML header → `TanWcs` + block 0 offset, on the two real headers seen (63 KB and 242 KB).
- WCS pixel↔sky against astropy reference values (generated once, committed as JSON).
- Stitch offsets for the four NGC 2862 skycells.
- Cutout WCS round trip: export JSON → sky position of the galaxy centre pixel.

## Left to the builder

- MAST `criteria` syntax to filter server-side (`[{"program":[1006]}]` did not filter). Fallback: crawl all and filter locally.
- Exact lz4 chunk framing (does each lz4 block carry a 4-byte uncompressed size?). Verify against a real chunk.
- YAML parser choice (custom tags must pass through untouched).
- lz4 decoder: small hand-written block decoder vs a dependency.
- Visit choice when exposure times tie.
- Credit wording per program.

## Open for the user

- Commit + push of this spec and the scaffold (repo is public; nothing committed yet). Add `.claude/rps/` to `.gitignore`.
