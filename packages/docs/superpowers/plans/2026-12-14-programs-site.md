# Programs site: plan

**Spec:** [`2026-12-14-programs-site-design.md`](../specs/2026-12-14-programs-site-design.md).

**Goal:** a static site at `/programs/` listing Roman's programs, a page per program with fields that deep-link into
the explorer.

**Architecture:** `packages/data/src/buildPrograms.ts` streams the inventory and writes one `Program` JSON per program
into `packages/website/content/programs/`. `packages/website` (Astro 7, React server components, MDX, pagefind) reads
them as content collections and renders an index, a page per program and a 404 into `dist/programs/`.

**Pins (from `~/Development/js/skymap/packages/website/package.json`):** astro 7.3.5, @astrojs/react 7.0.1,
@astrojs/mdx 8.0.2, pagefind 1.5.2, @astrojs/check 0.9.10, react/react-dom 19.2.5, @types/react 19.2.14,
@types/react-dom 19.2.3, typescript 6.0.3.

## Task 1: Prep: the view hash moves to `packages/shared`

**Files:** move `packages/explorer/src/utils/sky/url/{formatViewHash,parseViewHash,normalizeRotation}.ts` →
`packages/shared/src/utils/viewHash/`; `packages/explorer/src/@types/sky/ViewLink.ts` →
`packages/shared/src/@types/sky/ViewLink.ts`; the `MIN_LINK_FOV_DEG` … `VIEW_HASH_ROTATION_DECIMALS` constants of
`packages/explorer/src/utils/sky/sky.constants.ts` → `packages/shared/src/utils/viewHash/viewHash.constants.ts`; tests
`packages/explorer/tests/sky/url/{formatViewHash,parseViewHash}.test.ts` → `packages/shared/tests/utils/viewHash/`;
importers `store/sky/hashChangeSaga.ts`, `store/sky/writeViewHashSaga.ts`, `@types/sky/SkyView.ts`,
`@types/sky/SkyAdapter.ts`; `packages/shared/package.json` exports (`./utils/*`).

- [x] `git mv` the files; fix imports to `@roman-explorer/shared/utils/viewHash/<fn>` and `@roman-explorer/shared/@types/sky/ViewLink`.
- [x] `parseDebugHash` stays in the explorer (debug is the explorer's own flag).
- [x] No new test: a move; the moved tests and typecheck prove it.
- [x] `npx vitest run`, `npm run typecheck` green. Commit `refactor:`.

## Task 2: Prep: inventory row and crawl columns

**Files:** `packages/data/src/@types/skycells/InventoryRow.ts`, `packages/data/scripts/mast_inventory.constants.py`.

```ts
export type InventoryRow = {
    fileSetName: string;
    program: number;
    program_title: string;
    productLevel: string;
    optical_element: string;
    exposure_start_time: string; // ISO, '2026-11-09T11:58:00.5170000'
    exposure_time: number;
    s_region: string;
    investigator_name?: string;
    program_category?: string;
    program_subcategory?: string;
};
```

- [x] `COLUMNS` gains `"investigator_name", "program_category", "program_subcategory"`. Do not run the crawl.
- [x] No test (a type widening and a list entry). Commit `refactor:`.

## Task 3: Program types

**Files:** `packages/data/src/@types/programs/{Program,ProgramField,Footprint}.ts`, `packages/data/package.json`
exports (`./@types/programs/*`).

Field tables: spec, "The record". `Footprint = { size: Vec2; path: string }` (`size` is grid columns × rows).

- [x] No test (types). Commit with Task 4.

## Task 4: Pure helpers of the programs build

**review: yes** (sky geometry). **Files:** `packages/data/src/utils/skycells/programs/{programTitle,groupFields,footprintPath,pickThumb,skycellAreaDeg2,buildField,buildProgram}.ts`,
`packages/data/src/utils/skycells/programs/programs.constants.ts`, `packages/data/src/@types/programs/ProgramTitle.ts`,
`packages/data/src/utils/geometry/toRaDec.ts`, tests in `packages/data/tests/skycells/programs/`.

Signatures:

```ts
programTitle(titles: readonly string[]): ProgramTitle          // { title: string; car: string | null }
groupFields(skycells: readonly Skycell[], linkDeg: number): Skycell[][]   // largest first
footprintPath(skycells: readonly Skycell[], centre: Vec3): Footprint
pickThumb(skycells: readonly Skycell[], centre: Vec3): string | null
skycellAreaDeg2(corners: readonly Vec2[]): number
toRaDec(v: Vec3): Vec2                                        // ra in [0, 360)
buildField(skycells: readonly Skycell[]): ProgramField
buildProgram(id: number, rows: readonly InventoryRow[]): Program
```

Constants (`programs.constants.ts`): `FIELD_LINK_DEG = 0.115` (1.5 × the 4.6′ skycell, diagonals included);
`FOOTPRINT_MAX_CELLS = 64`; `FOV_MARGIN = 1.2`; `MIN_FIELD_FOV_DEG = 0.2`; `THUMB_FILTER_ORDER = ['F158','F146','F129','F106','F184','F087','F213','F062']`;
`TITLE_PLACEHOLDER = 'WFI_IMAGING'`; the CAR prefix regex.

Tests (hand-computed or real titles):

- [x] `programTitle strips the CAR prefix in each spelling`: `'CAR-916.5: Orion Nebula/Trapezium Cluster'` → `{ title: 'Orion Nebula/Trapezium Cluster', car: 'CAR-916.5' }`; `'CAR 141: WFI Spectrophotometric Response'` → car `'CAR-141'`; `'CAR171 - Ghosts and Scattered light'` → `'Ghosts and Scattered light'`, car `'CAR-171'`.
- [x] `programTitle keeps a title with no CAR prefix`: `'WFI Bandpass Uniformity'` → car null.
- [x] `programTitle skips the WFI_IMAGING placeholder`: `['WFI_IMAGING', 'CAR-170: Straylight From Sky']` → `'Straylight From Sky'`.
- [x] `programTitle repairs the mis-encoded dash`: `'CAR-095 WFI Defocus Guiding â?? with ACM moves - CAR-95'` → title contains `'Guiding – with'`.
- [x] `groupFields joins a row of touching skycells into one field` (5 cells 0.0767° apart in RA at dec 0 → 1 field of 5).
- [x] `groupFields splits far-apart groups, largest first` (3 cells near (10, 0), 1 cell at (200, 40) → sizes [3, 1]).
- [x] `groupFields joins across RA 0` (cells at 359.97 and 0.03, dec 0 → 1 field).
- [x] `footprintPath fills one run per row for a single skycell`: a 0.0767° square at (0, 0), centred → `size` [2, 2], path has exactly 2 `M` runs, each `h2`.
- [x] `footprintPath puts east on the left`: two cells at RA 0.2 and RA 0 (dec 0) → the RA-0.2 cell's run starts at x = 0.
- [x] `footprintPath caps the grid at 64 cells across a wide field`: cells spread over 10° → both `size` entries ≤ 64.
- [x] `pickThumb prefers F158 nearest the centre`, `pickThumb falls back down the filter order` (only F213 → its fileSetName), `pickThumb returns null with no filters`.
- [x] `skycellAreaDeg2 of a 1° square on the equator is about 1 deg²` (±0.001).
- [x] `toRaDec returns RA in [0, 360)` ([0, −1, 0] → [270, 0]).
- [x] `buildProgram counts visits and exposures from L1/L2 names` (fixture rows: two exposures of one visit and one of another → visits 2, exposures 3; dates from min/max `exposure_start_time`; a program with only L1 rows → `fields: []`).
- [x] Implement; tests green. Commit `feat(data):`.

## Task 5: The build-programs script

**Files:** `packages/data/src/buildPrograms.ts`, `packages/data/src/buildIndex.constants.ts` (`PROGRAMS_DIR`, a URL to
`../../website/content/programs/`), `packages/data/package.json` (`"build-programs": "tsx src/buildPrograms.ts"`), root
`package.json` (`build-programs`), `.prettierignore` (`packages/website/content/programs/*.json`).

- [x] Stream `INVENTORY` (from `buildIndex.constants.ts`) like `buildIndex.ts`; bucket rows by program; delete the
      directory's `*.json` (never `*.mdx`); write `buildProgram` per program as `<id>.json`, pretty-printed.
- [x] Log: programs written, with fields, detector-only, largest file size.
- [x] Run once against the main checkout's inventory (symlink `packages/data/mast` to it; gitignored). Commit the JSON
      as `data:`. No test (orchestration; Task 4 covers the logic).

## Task 6: Website workspace and config

**Files:** `packages/website/{package.json,astro.config.mjs,tsconfig.json,README.md}`,
`packages/website/src/{env.d.ts,content.config.ts}`, `packages/website/src/site.constants.ts` (`BASE`, `SITE_ORIGIN`,
`INDEXABLE`), `packages/website/src/utils/{sitemapXml,robotsTxt}.ts` (copied from skymap), root `package-lock.json`.

- `package.json` scripts: `dev` (`astro dev`), `build` (`astro build`), `typecheck` (`astro check`), `preview`.
- `astro.config.mjs`: skymap's shape: `trailingSlash: 'always'`, `build: { format: 'directory', inlineStylesheets: 'always' }`,
  `markdown.syntaxHighlight: false`, `generateScopedName` = `{folder}-{class}`, `crawlFiles` (sitemap into outDir,
  robots.txt into its parent, only when `INDEXABLE`), `searchIndex` (pagefind `createIndex`, ready-made UI files
  removed). `base: '/programs/'`, `outDir: dist/programs`, `site: SITE_ORIGIN`. Integrations: react, mdx.
- `SITE_ORIGIN = process.env.ROMAN_SITE_ORIGIN`; `INDEXABLE = SITE_ORIGIN !== undefined`.
- `content.config.ts`: `programs` (glob `*.json`, base `./content/programs`, schema `satisfies z.ZodType<Program>`),
  `programNotes` (glob `*.mdx`, same base; front matter `{ target: string; source: string; sourceUrl: string }`).
- README: what the site is, `npm run build-programs`, how to fill PI/category (re-crawl, then rebuild), and the deploy
  merge (spec, "Serving at /programs/").
- [x] No test: config. `npm run build -w @roman-explorer/website` builds an empty shell. Commit `feat(website):`.

## Task 7: Layout, styles and shared bits

**Files:** `packages/website/src/layouts/Base.astro`, `packages/website/src/styles/site.css` (imports
`packages/shared/src/styles/tokens.css`; site type and rem spacing tokens; element rules), components
`src/components/shared/{FilterChips,SiteHeader,SiteFooter}/`, `src/utils/{explorerHref,thumbUrl,formatDateRange,formatArea}.ts`,
`src/@types/` as needed, tests `packages/website/tests/utils/explorerHref.test.ts`.

- `explorerHref(field: ProgramField): string`; test `explorerHref writes a root-relative explorer view link`:
  `{ centre: [83.82211, -5.39111], fovDeg: 1.23456 }` → `'/#ra=83.8221&dec=-5.3911&fov=1.23'`.
- `formatDateRange('2026-09-30', '2026-10-08')` → `'30 Sep – 8 Oct 2026'`; same day → `'8 Oct 2026'`. Test both
  (`formatDateRange` joins a range within one year; `… prints one date for a one-day program`).
- Dark only, tokens for colour; body in the system sans the explorer uses, display face for titles, mono for numbers.
- [x] Commit `feat(website):`.

## Task 8: Index page

**Files:** `src/pages/index.astro`, components `src/components/programs/{SkyMap,ProgramList,ProgramRow,DetectorOnlyList,ProgramSearch}/`,
`src/utils/mollweide.ts` + test, `src/scripts/programSearch.ts`, `src/@types/search/` (pagefind's API shape).

- `mollweide(raDeg: number, decDeg: number): Vec2` in units where the ellipse is 2√2 × √2; RA 0 in the middle, east to
  the left, north up (+y). Tests: `mollweide puts RA 0, Dec 0 at the centre`; `mollweide puts RA 90 on the left half`
  ((90, 0) → (−√2, 0)); `mollweide puts the north pole at the top` ((0, 90) → (0, √2)).
- Search: the input filters `[data-program-row]` by pagefind result URLs; status `role="status"`; Escape and the clear
  button empty it; pagefind missing → "Search is unavailable in this build".
- [x] Commit `feat(website):`.

## Task 9: Program page, notes and 404

**Files:** `src/pages/[id].astro`, `src/pages/404.astro`, components `src/components/program/{ProgramFacts,FieldsTable,Footprint,FieldThumb}/`,
`content/programs/<id>.mdx` for the programs the STScI page covers with sky images: 1006, 1009, 1018, 1042, 1043, 1049,
1054, 1055, 1059, 1060, 1061, 1062, 1083, 1084, 1086, 1087, 1088, 1089, 1093.

- `getStaticPaths` from `programs` where `fields.length > 0`; `data-pagefind-body` on the page's main.
- Each note: front matter `target`, `source` (the category page's name), `sourceUrl`; one short paragraph in plain words
  drawn from that page.
- [x] Commit `feat(website):` (notes as `docs:`-free content in the same commit).

## Task 10: Verify

- [x] `npm run build`, `npm run typecheck`, `npx vitest run`, `npm run format:check`.
- [x] Serve the merged layout (explorer `dist/` + website `dist/`) on a free port; headless screenshots of the index,
      `/programs/1083/` and `/programs/1020/` at 1728 and 400 wide; stop the server.

## Definition of Done

- **Deliverables:** `packages/website` workspace; `npm run build-programs`; 63 committed JSON files; 19 MDX notes;
  `@roman-explorer/shared/utils/viewHash/*`; `Program`/`ProgramField`/`Footprint` types.
- **Observable:** the index shows 46 program rows, 17 detector-only entries and a dot per field; typing `orion` narrows
  the list to 1083 and Escape restores it; `/programs/1083/` shows 2 fields whose "Open in the explorer" links read
  `/#ra=…&dec=…&fov=…`; `/programs/1020/` shows 19 fields; a note shows its STScI source link; at 400 px nothing
  overflows sideways.
- **Deferred:** filtered MAST search links; PI/category values (need a crawl); the production deploy and
  `ROMAN_SITE_ORIGIN`; a `#program=` highlight in the explorer; skymap's dev review plugins; a landing page at `/`.
