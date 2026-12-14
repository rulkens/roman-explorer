# Programs site: design

Status: **approved shape, 2026-12-14.**
- **Asks:** the design draft (`.claude/desk/programs-overview-design.md`, main checkout) and the owner's four answers below.
- **Packaging:** one branch, `feat/programs-site`; prep commits first.

Owner rulings are marked **owner**. Calls the owner did not make are marked *controller's call*, each with a one-line reason.

## Intent

**Person and job.** As a curious visitor I need to see which observing programs Roman has run, what each one pointed at
and in which filters, so that I can pick one and look at it in colour in the explorer.

The explorer answers "what is here?" for a place on the sky. This site answers "what did Roman do?" for each program,
and every answer ends in a deep link into the explorer.

## Rulings

- **owner:** the package is `packages/website` (`@roman-explorer/website`), served at `/programs/` on the explorer's
  origin, so explorer links are plain root-relative URLs (`/#ra=…`).
- **owner:** the 46 programs with L3 skycell coadds get a page each. The 17 detector-only programs (darks, focus sweeps,
  guiding tests) appear as a short list on the index, with no page.
- **owner:** every program shows its MAST fields (title, numbers, dates, filters, and PI and category where crawled).
  Where someone has written one, a hand-written MDX paragraph adds the plain-words "what and why", cited. The plain-words
  source is STScI's [Roman Commissioning Datasets](https://roman-docs.stsci.edu/roman-news-hub/roman-commissioning-datasets)
  page and its category pages; each note cites the page it is drawn from.
- **owner:** the shape is an index (all-sky dot map, pagefind search, one row per program) and a page per program (facts,
  a fields table whose rows deep-link into the explorer, a footprint SVG and a MAST thumbnail per field).
- **owner:** the MAST crawl's `COLUMNS` gains `investigator_name`, `program_category` and `program_subcategory`, but no
  re-crawl happens in this effort. The build reads them only where a row carries them; until the next crawl every page
  shows them absent.
- **owner:** the committed per-program JSON is generated from the local, gitignored inventory; the inventory itself is
  never committed.
- *Controller's call:* the site is static Astro with components as server-rendered React (no hydration), like skymap.
  **Why:** the conventions tests sweep `.ts`/`.tsx`, so the site's components are held to the same rules as the
  explorer's; `.astro` stays for pages and the layout only.
- *Controller's call:* body copy is the system sans the explorer's panels use, and the site adds rem type and
  spacing scales in `site.css` (as skymap's site does). **Why:** the only Sora file shipped is weight 100, too thin
  to read at body size on black, and the shared px scales stop at panel sizes.
- *Controller's call:* generated JSON and the MDX notes live in `packages/website/content/programs/`, outside `src/`.
  **Why:** 63 data files are not source; `folderSize` (12 entries) sweeps `src/` and rightly does not apply to data.

## What the data holds

From a pass over `packages/data/mast/inventory.jsonl` (919,518 rows, crawled 2026-12-12):

- 63 programs, all commissioning, dated 2026-09-12 to 2026-12-12. 46 have L3 skycell rows.
- Per row: `program`, `program_title`, `optical_element`, `exposure_start_time`, `exposure_time`, `s_region`,
  `fileSetName`, `productLevel`. An L1/L2 `fileSetName` starts with the visit id (`r0108301001001001001`) and then the
  exposure number (`_0001`), so visits and exposures are distinct counts of those. An L3 name carries the skycell and the
  filter (`parseFileSetName`).
- Fields: skycells whose centres lie within 1.5 skycell widths (0.115°, diagonals included) of a neighbour form a field.
  Measured: 1083 has 2 fields (Orion, and the ecliptic moving-object field), 1020 has 19, 1087 has 2 (29,892 and 315
  skycells). The count is the same at 2 and at 1.5 widths for every program, so the threshold is not delicate.
- No abstracts and no target names in MAST (the 138-column list has no `target_name`). The plain-words target of a
  program comes only from its MDX note.
- Quirks: 1022 and 1063 carry a placeholder title `WFI_IMAGING` on some rows; 1031's title is mis-encoded (`â??`); most
  titles open with a CAR number (`CAR-916.5: `, `CAR 141: `, `CAR171 - `).
- Thumbnails: every L3 file set has `https://stpubdata.s3.us-east-1.amazonaws.com/roman/public/<program>/L3/<fileSetName>_thumb.png`
  (checked: 200 for `r01083_p_v01003001001001_301m21x28y64_f158`).
- MAST has no verified per-program search URL; pages link the Roman WFI search form
  (`https://mast.stsci.edu/search/ui/#/roman_wfi`) and name the program number beside it.

## Approaches

1. **Static Astro site, build-time JSON (picked).** Matches skymap, crawlable, no runtime cost, search for free. The
   cost: data is as fresh as the last crawl and commit.
2. **A route inside the explorer app** (React + Redux, reading the D1 API). One app, but it puts listing pages in a WebGL
   app's bundle, gives up static HTML and search, and the D1 seed lacks visits and dates.
3. **Astro pages reading the API at request time** (SSR on Workers). Always fresh, but a server for data that changes
   once per crawl.
4. **Plain generated HTML from a Node script.** Smallest, but drops MDX notes, components and pagefind, and drifts from
   skymap's setup.

Layouts considered for the program page (ui-ux step 4):

- **A. Facts, note, then a fields table (picked).** The table compares fields at a glance (1020 has 19), and each row
  carries its own explorer link, footprint and thumbnail.
- **B. One card per field in a grid.** Prettier for 1–3 fields, but 19 cards bury the numbers and repeat labels.
- **C. One big footprint map of all fields.** Fields can be 100° apart (1020), so one map shows dots, not footprints.

At 400 px the table folds into one block per field (CSS grid on the rows), keeping the same order and labels.

## Data flow

```
packages/data/mast/inventory.jsonl   (gitignored)
        │  npm run build-programs   (packages/data/src/buildPrograms.ts: streams rows, groups per program)
        ▼
packages/website/content/programs/<id>.json   (generated, committed, one per program; the script rewrites them all)
packages/website/content/programs/<id>.mdx    (hand-written note, never touched by the script)
        │  Astro content collections: `programs` (JSON, zod schema typed against `Program`) + `programNotes` (MDX)
        ▼
packages/website/dist/programs/   static pages + pagefind index (+ sitemap when live)
```

- The JSON is committed because the inventory is gitignored and CI cannot crawl MAST (same reason as `regions.json`).
- `Program`, `ProgramField` and `Footprint` are types in `packages/data/src/@types/programs/`, exported by the data
  package; the website's zod schema `satisfies z.ZodType<Program>`, so the script and the pages cannot drift.
- The script reuses `groupSkycells` (run per program: best coadd per filter, corners), `parseFileSetName`,
  `sphericalCap` and `makeTangentProjector`. It does not read the D1 seed: the seed drops visits and dates.

## The record

`Program` (one JSON file, `<id>.json`):

| Field | Type | Meaning |
|---|---|---|
| `id` | number | MAST program number |
| `title` | string | title without the CAR prefix, placeholder and mis-encoding fixed |
| `car` | string \| null | commissioning activity, `CAR-916.5`, from the title |
| `pi` | string \| null | `investigator_name`, null until a crawl carries it |
| `category` | string \| null | `program_category` and `program_subcategory` joined, `COM · WFI`; null until crawled |
| `elements` | string[] | every optical element in the program, sorted (`F158`, `GRISM`, `DARK`) |
| `firstDate`, `lastDate` | string | `YYYY-MM-DD` of the earliest and latest `exposure_start_time` |
| `visits`, `exposures` | number | distinct visit ids and visit+exposure pairs over L1/L2 rows |
| `skycells` | number | distinct L3 skycells |
| `areaDeg2` | number | summed skycell area, deg², 2 decimals |
| `fields` | ProgramField[] | largest first; empty for a detector-only program |

`ProgramField`:

| Field | Type | Meaning |
|---|---|---|
| `centre` | Vec2 | [ra, dec] degrees, the mean direction of its skycell centres, 4 decimals |
| `fovDeg` | number | the explorer view across: the field's diameter × 1.2, at least 0.2° |
| `skycells`, `areaDeg2` | number | as above, for this field |
| `filters` | string[] | filters of its L3 coadds, sorted |
| `thumb` | string \| null | `fileSetName` of the coadd whose MAST thumbnail represents the field |
| `footprint` | Footprint | `{ size: Vec2, path: string }`: grid columns × rows and an SVG path in grid units |

- **Thumbnail pick:** the first filter present in the order F158, F146, F129, F106, F184, F087, F213, F062 (mid-band
  first), then the skycell with that filter nearest the field centre, then its longest exposure (`groupSkycells` with no regions).
- **Footprint:** skycells projected gnomonically about the field centre, east to the left, north up, rasterised on a grid
  whose cell is the larger of half a skycell and the field's extent / 64; a cell is filled when a skycell's projected box
  covers the cell centre, or holds the skycell's centre. Rows of filled cells become `M x y h n v1 h-n z` runs. This
  keeps 1087's 29,892 skycells under 64 × 64 cells, every SVG under ~50 KB, and needs no second branch for large fields.
- **Deep link:** `explorerHref(field)` = `/` + `formatViewHash('', { center, fovDeg, rotationDeg: 0 })`, the same
  writer the explorer uses for its own address bar.

## Pages

1. **Index, `/programs/`.** Title and one-line lead; an all-sky Mollweide SVG (RA 0 in the middle, east to the left)
   with one dot per field linking to its program; a search box (pagefind over program pages); one row per program with
   the plain-words target (from the note) or the title first, then the title, filter chips, date range, sky area and
   program number; then "Programs without sky images", a compact list of the detector-only programs. A footer line says
   where the data comes from and the latest observation date (computed).
2. **Program page, `/programs/<id>/`.** Back link to the index; eyebrow with program number and CAR; title; facts (dates,
   visits, exposures, sky area, skycells, filters, PI and category when present); the note with its source link; the
   fields table (footprint, thumbnail, centre, skycells, area, filters, "Open in the explorer"); a link to the MAST
   Roman WFI search naming the program number.
3. **404**, a short page with a link back to the index.

States designed for: one field and nineteen; a title with no CAR prefix; no note (title leads); no thumbnail (a
placeholder box saying "No preview"); elements that are only GRISM/PRISM besides the imaging filters (neutral chips);
no PI/category (rows left out); search with no match (status line and a clear button); search unavailable (dev
server, no index: status line says so).

Search: the box filters the program rows in place, hiding rows whose page is not in pagefind's results; the status line
(`role="status"`) says how many match; Escape clears. One list, one way to find a program.

## Serving at `/programs/`

- Astro `base: '/programs/'`, `outDir: dist/programs`, so `packages/website/dist/` mirrors the origin's path layout.
- **Deploy:** the explorer has no production deploy yet (v0 deferred it; `packages/api/wrangler.jsonc` is local-only with
  a placeholder D1 id). Nothing is wired here. What a deploy needs is written in `packages/website/README.md`: merge
  `packages/explorer/dist/` and `packages/website/dist/` into one static-assets directory (Workers static assets or
  Pages), with `/programs/*` served from it and `not_found_handling` pointing at `/programs/404.html` for that prefix.
- Fonts come from `tokens.css` as root-absolute `/fonts/…`, which the explorer serves on the same origin. A standalone
  `astro preview` therefore shows fallback fonts; verification serves the merged layout instead.
- **Live switch:** one value, `ROMAN_SITE_ORIGIN`. Unset (today), the pages carry `noindex` and no sitemap is written.
  Set, the canonical links, `/programs/sitemap.xml` and the origin's `robots.txt` (in `dist/`) are written.

## Ground preparation

Ideal shape: the view-link contract (`#ra=…&dec=…&fov=…`) has one home both apps read; the inventory row type names
every field the builds read; the site is a workspace like the others, swept by the same conventions.

- **Prep 1: move the view hash to `packages/shared`.** `formatViewHash`, `parseViewHash`, `normalizeRotation`, the hash
  constants and `ViewLink` move from `packages/explorer/src/utils/sky/url/` and `sky.constants.ts` to
  `packages/shared/src/utils/viewHash/` and `packages/shared/src/@types/sky/ViewLink.ts`, with their tests. Verdict:
  **growth** (a second writer of the same link; copying it would let the two drift).
- **Prep 2: `InventoryRow` names the program fields.** Adds `optical_element`, `exposure_start_time` and the optional
  `investigator_name`, `program_category`, `program_subcategory`; the crawl's `COLUMNS` gains the last three.
  Verdict: **growth**.
- **Conventions sweeps:** they already cover `packages/website/src` through `packageDirs('src')`; no change needed. Not
  swept: `.astro` files (pages and the layout only, kept thin) and `content/` (data).
- **Bolt-on, accepted:** `buildPrograms.ts` sits beside `buildIndex.ts` as a second script over the same stream. Sharing
  a reader is a later refactor if a third build appears.

## Success criteria

- `/programs/` lists 46 programs with pages and 17 without, a dot per field on the sky map, and search narrows the list.
- `/programs/1083/` shows 2 fields with footprints, thumbnails and working explorer links; `/programs/1020/` shows 19.
- The notes cite the STScI page they are drawn from.
- `npm run build`, `npm run typecheck`, `npx vitest run` and `npm run format:check` cover the website and pass.

## Deferred

- A filtered MAST search link per program (no verified URL format).
- PI and category values: run `npm run crawl -w @roman-explorer/data` (fresh inventory), then `npm run build-programs`.
- The production deploy and `ROMAN_SITE_ORIGIN`.
- A `#program=` highlight in the explorer; skymap's dev feedback and review plugins; a landing page at `/`.
