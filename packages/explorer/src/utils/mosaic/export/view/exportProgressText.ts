import { exportPercent } from './exportPercent';
import {
    EXPORTING_TEXT,
    PART_SEPARATOR,
    PERCENT_SUFFIX,
    PREPARING_TEXT,
    SAVING_TEXT,
} from './exportView.constants';

/**
 * A running export's line. Progress counts tiles read back, and a level the dev server must build first
 * holds a tile for the whole build, so while one runs (`building`) the line names that step, not a frozen percent.
 */
export function exportProgressText(done: number, total: number, building: boolean): string {
    if (building) return PREPARING_TEXT;
    if (done === total) return SAVING_TEXT;
    return `${EXPORTING_TEXT}${PART_SEPARATOR}${exportPercent(done, total)}${PERCENT_SUFFIX}`;
}
