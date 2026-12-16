/**
 * The site's place on the explorer's origin, and the one switch to going live. `ROMAN_SITE_ORIGIN`
 * unset (no deploy yet): pages carry `noindex` and no sitemap is written. Set: canonical links,
 * `sitemap.xml` and `robots.txt` use it. Nothing else reads the environment.
 */
export const BASE = '/programs/';
export const SITE_ORIGIN: string | undefined = process.env.ROMAN_SITE_ORIGIN;
export const INDEXABLE = SITE_ORIGIN !== undefined;
/** The explorer is the origin's root; its view links are `/#ra=…`. */
export const EXPLORER_PATH = '/';
