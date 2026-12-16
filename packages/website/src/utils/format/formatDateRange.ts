import { MONTHS } from './format.constants';

/** `30 Sep – 8 Oct 2026` from two `YYYY-MM-DD` dates; one date when they are the same day; both years when they differ. */
export function formatDateRange(first: string, last: string): string {
    const day = (iso: string, withYear: boolean) => {
        const [year, month, date] = iso.split('-').map(Number);
        return `${date} ${MONTHS[month - 1]}${withYear ? ` ${year}` : ''}`;
    };
    if (first === last) return day(last, true);
    return `${day(first, first.slice(0, 4) !== last.slice(0, 4))} – ${day(last, true)}`;
}
