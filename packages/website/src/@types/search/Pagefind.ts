import type { PagefindSearch } from './PagefindSearch';

/**
 * The part of pagefind's browser API the index page uses (`/programs/pagefind/pagefind.js`).
 * `debouncedSearch` resolves null when a newer call superseded it.
 */
export type Pagefind = {
    options(options: { baseUrl: string }): Promise<void>;
    debouncedSearch(query: string): Promise<PagefindSearch | null>;
};
