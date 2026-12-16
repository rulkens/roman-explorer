# website

The programs site: every Roman observing program so far, with a page per program whose fields open in the
explorer. Static Astro (React components rendered at build time, MDX notes, pagefind search), served at
`/programs/` on the explorer's origin. Design: `packages/docs/superpowers/specs/2026-12-14-programs-site-design.md`.

```bash
npm run dev -w @roman-explorer/website       # astro dev at /programs/ (no search index in dev)
npm run build -w @roman-explorer/website     # → dist/programs/ (+ pagefind index)
```

## The data

`content/programs/<id>.json` is generated and committed: one record per program, written by

```bash
npm run build-programs     # reads packages/data/mast/inventory.jsonl (gitignored), rewrites every .json
```

`content/programs/<id>.mdx` is a hand-written note: front matter `target` (the plain-words target, which leads
the program's row and title), `source` and `sourceUrl` (the STScI page it is drawn from), then one short
paragraph. The script never touches the notes.

**PI and category.** The crawl asks MAST for `investigator_name`, `program_category` and `program_subcategory`
since 2026-12-14, but the committed records come from the 2026-12-12 inventory, which lacks them, so pages leave
those rows out. To fill them: `npm run crawl -w @roman-explorer/data` (a fresh crawl; move the old
`inventory.jsonl` aside first, the crawl resumes into an existing file), then `npm run build-programs`.

## Serving at `/programs/`

`dist/` mirrors the origin: the pages are in `dist/programs/`, and links into the explorer are root-relative
(`/#ra=…&dec=…&fov=…`). The explorer has no production deploy yet; when it gets one:

- Merge `packages/explorer/dist/` and `packages/website/dist/` into one static-assets directory (Cloudflare
  Workers static assets or Pages), the website's files under `programs/`.
- Serve `/programs/404.html` for a missing address under `/programs/`.
- Set `ROMAN_SITE_ORIGIN` (for example `https://<host>`) at build time: it turns on canonical links,
  `dist/programs/sitemap.xml` and `dist/robots.txt`, and drops the `noindex` meta. Unset, nothing is indexed.

The site's fonts are the explorer's (`/fonts/…`, from `tokens.css`), so a standalone `astro preview` shows
fallback faces; serve the merged directory to see the real thing.
