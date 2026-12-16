/**
 * The index page's search: loads pagefind on first use, and on each query hides the program rows
 * whose page is not among the results. The rows stay in the page, so clearing the query (Escape or
 * the button) only unhides them. The dev server has no index, and says so in the status line.
 */
import type { Pagefind } from '../@types/search/Pagefind';
import { BASE } from '../site.constants';
import { searchStatus } from '../utils/search/searchStatus';
import { PAGEFIND_PATH, SEARCH_UNAVAILABLE } from './programSearch.constants';

export function startProgramSearch(root: HTMLElement): void {
    const input = root.querySelector('input')!;
    const clear = root.querySelector<HTMLButtonElement>('[data-search-clear]')!;
    const status = root.querySelector('[role="status"]')!;
    const rows = [...document.querySelectorAll<HTMLElement>('[data-program-row]')];
    let pagefind: Promise<Pagefind | null> | null = null;

    const load = () =>
        (pagefind ??= import(/* @vite-ignore */ `${BASE}${PAGEFIND_PATH}`).then(
            async (module: Pagefind) => {
                await module.options({ baseUrl: BASE });
                return module;
            },
            () => null,
        ));

    const show = (urls: Set<string> | null) => {
        for (const row of rows) row.hidden = urls !== null && !urls.has(row.dataset.url ?? '');
    };

    const update = async () => {
        const query = input.value.trim();
        clear.hidden = query === '';
        if (query === '') {
            show(null);
            status.textContent = '';
            return;
        }
        const api = await load();
        if (api === null) {
            status.textContent = SEARCH_UNAVAILABLE;
            return;
        }
        const search = await api.debouncedSearch(query);
        if (search === null || input.value.trim() !== query) return;
        const pages = await Promise.all(search.results.map((result) => result.data()));
        const urls = new Set(pages.map((page) => page.url));
        show(urls);
        status.textContent = searchStatus(
            query,
            rows.filter((row) => !row.hidden).length,
            rows.length,
        );
    };

    input.addEventListener('focus', () => void load(), { once: true });
    input.addEventListener('input', () => void update());
    input.addEventListener('keydown', (event) => {
        if (event.key !== 'Escape' || input.value === '') return;
        event.preventDefault();
        input.value = '';
        void update();
    });
    clear.addEventListener('click', () => {
        input.value = '';
        input.focus();
        void update();
    });
}
