import { FILTER_ID } from './filters.constants';

/** The explorer's colour token for an imaging filter (`var(--color-filter-f158)`), or null for GRISM, PRISM and DARK. */
export function filterHue(element: string): string | null {
    return FILTER_ID.test(element) ? `var(--color-filter-${element.toLowerCase()})` : null;
}
