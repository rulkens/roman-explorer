/**
 * Programs site: Astro config, cut down from skymap's (packages/website there). The site is served at
 * `/programs/` on the explorer's origin, so `dist/` mirrors the origin: pages in `dist/programs/`, the
 * origin's robots.txt in `dist/` (live only). The deploy merges this `dist/` with the explorer's (README).
 */
import mdx from '@astrojs/mdx';
import react from '@astrojs/react';
import { defineConfig } from 'astro/config';
import { createIndex } from 'pagefind';
import { readdirSync, rmSync, writeFileSync } from 'node:fs';
import { basename, dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

import { BASE, INDEXABLE, SITE_ORIGIN } from './src/site.constants.ts';
import { robotsTxt } from './src/utils/crawl/robotsTxt.ts';
import { sitemapXml } from './src/utils/crawl/sitemapXml.ts';

const distDir = resolve(import.meta.dirname, 'dist');

const crawlFiles = {
    name: 'crawl-files',
    hooks: {
        'astro:build:done': ({ dir, pages }) => {
            if (!INDEXABLE) return;
            const urls = pages
                .map((p) => new URL(p.pathname, SITE_ORIGIN + BASE).href)
                .filter((u) => !u.endsWith('/404/'));
            writeFileSync(join(fileURLToPath(dir), 'sitemap.xml'), sitemapXml(urls));
            writeFileSync(
                join(distDir, 'robots.txt'),
                robotsTxt(new URL(`${BASE}sitemap.xml`, SITE_ORIGIN).href),
            );
        },
    },
};

// The search index is cut from the built pages, into the build itself; only the program pages carry
// `data-pagefind-body`, so only they are indexed.
const searchIndex = {
    name: 'search-index',
    hooks: {
        'astro:build:done': async ({ dir, logger }) => {
            const out = fileURLToPath(dir);
            const { index, errors } = await createIndex();
            if (!index) throw new Error(`pagefind: ${errors.join('; ')}`);
            await index.addDirectory({ path: out });
            const { outputPath } = await index.writeFiles({ outputPath: join(out, 'pagefind') });
            // Pagefind also writes its ready-made interfaces; the index page draws its own (ProgramSearch).
            for (const name of readdirSync(outputPath))
                if (/-ui\.|-highlight\./.test(name)) rmSync(join(outputPath, name));
            logger.info(`search index written to ${outputPath}`);
        },
    },
};

// CSS-module class names are `{folder}-{class}`: every component has a folder of its own, so the folder
// is already a unique prefix and the compiled CSS stays readable. Same rule as skymap's site.
const generateScopedName = (name, file) => `${basename(dirname(file))}-${name}`;

export default defineConfig({
    site: SITE_ORIGIN,
    base: BASE,
    outDir: join(distDir, 'programs'),
    trailingSlash: 'always',
    // The stylesheet is a few KB: inlined, it saves the one render-blocking round trip.
    build: { format: 'directory', inlineStylesheets: 'always' },
    markdown: { syntaxHighlight: false },
    integrations: [react(), mdx(), crawlFiles, searchIndex],
    vite: {
        css: { modules: { generateScopedName } },
        // The search script imports pagefind's bundle at run time (scripts/programSearch.ts). Inlined into the
        // page, Vite's preload wrapper around that import is left undefined; as a file of its own it is not.
        build: { assetsInlineLimit: 0 },
    },
});
