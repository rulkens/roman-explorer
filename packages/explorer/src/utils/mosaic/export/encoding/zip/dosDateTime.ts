import { DOS_EPOCH_YEAR } from './zip.constants';

/** A local time as zip's MS-DOS pair: time (2 s steps) in the low 16 bits, date in the high 16. */
export function dosDateTime(when: Date): number {
    const time = (when.getHours() << 11) | (when.getMinutes() << 5) | (when.getSeconds() >> 1);
    const date =
        ((when.getFullYear() - DOS_EPOCH_YEAR) << 9) |
        ((when.getMonth() + 1) << 5) |
        when.getDate();
    return ((date << 16) | time) >>> 0;
}
