import type { ExportDelivery } from '../../../../@types/mosaic/export/files/ExportDelivery';
import type { ExportFormat } from '../../../../@types/mosaic/export/ExportFormat';

/** Byte units smallest first, decimal as a file manager shows them. */
export const BYTE_UNITS = [
    { name: 'KB', bytes: 1e3 },
    { name: 'MB', bytes: 1e6 },
    { name: 'GB', bytes: 1e9 },
];

/** A size shows one decimal below this many units, none from it. */
export const WHOLE_FROM = 100;

/** Significant digits of a pixel scale: 0.055″, 0.22″, 1.8″. */
export const SCALE_DIGITS = 2;

/** Joins a level's parts, and the thousands of a pixel count (a narrow no-break space). */
export const PART_SEPARATOR = ' · ';
export const THOUSANDS_SEPARATOR = '\u202f';
export const BUILDS_FIRST_SUFFIX = 'builds first';
export const LEVEL_PREFIX = 'L';
export const ARCSEC_UNIT = '″/px';
export const SIZE_JOINER = ' × ';
export const SIZE_UNIT = 'px';

/** A running export's line, in the panel and the collapsed row. */
export const PERCENT_SUFFIX = '%';
export const EXPORTING_TEXT = 'Exporting';
export const PREPARING_TEXT = 'Preparing data';
export const OF_TEXT = ' of ';
/** While the files close and, on a download, the browser takes it over. */
export const FINISHING_TEXT: Record<ExportDelivery, string> = {
    picked: 'Saving files',
    download: 'Handing the download to your browser',
};

export const FORMAT_NOUN: Record<ExportFormat, string> = { tiffSet: 'a TIFF', psb: 'a PSB' };
export const FILE_FIX: Record<ExportFormat, string> = {
    tiffSet: 'Pick a coarser level or Layered PSB.',
    psb: 'Pick a coarser level.',
};
export const FRAME_FIX = 'Pick a coarser level.';
