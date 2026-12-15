import { THOUSANDS_SEPARATOR } from './exportView.constants';

/** A whole number with a narrow no-break space between its thousands: 3 600. */
export function formatCount(n: number): string {
    return String(n).replace(/\B(?=(\d{3})+(?!\d))/g, THOUSANDS_SEPARATOR);
}
