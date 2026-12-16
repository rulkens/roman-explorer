import type { ExportProgress } from '../../../../@types/mosaic/export/job/ExportProgress';
import { exportPercent } from './exportPercent';
import {
    EXPORTING_TEXT,
    OF_TEXT,
    PART_SEPARATOR,
    PERCENT_SUFFIX,
    PREPARING_TEXT,
    SAVING_TEXT,
} from './exportView.constants';

/** A running export's line: the coadds ready while they build, then the tiles as a percent, then the save. */
export function exportProgressText({ ready, coadds, done, total }: ExportProgress): string {
    if (ready < coadds) return `${PREPARING_TEXT}${PART_SEPARATOR}${ready}${OF_TEXT}${coadds}`;
    if (done === total) return SAVING_TEXT;
    return `${EXPORTING_TEXT}${PART_SEPARATOR}${exportPercent(done, total)}${PERCENT_SUFFIX}`;
}
