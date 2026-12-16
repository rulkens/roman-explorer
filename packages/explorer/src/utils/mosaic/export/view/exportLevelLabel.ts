import type { ExportLevel } from '../../../../@types/mosaic/export/estimate/ExportLevel';
import {
    ARCSEC_UNIT,
    BUILDS_FIRST_SUFFIX,
    LEVEL_PREFIX,
    PART_SEPARATOR,
    SCALE_DIGITS,
    SIZE_JOINER,
    SIZE_UNIT,
} from './exportView.constants';
import { formatCount } from './formatCount';

/** A level select's option: `L2 · 0.22″/px · 3 600 × 3 600 px`, then `builds first` where the mosaic has no such level yet. */
export function exportLevelLabel({ level, arcsecPerPx, size, buildsFirst }: ExportLevel): string {
    const [width, height] = size.map(formatCount);
    return [
        `${LEVEL_PREFIX}${level}`,
        `${Number(arcsecPerPx.toPrecision(SCALE_DIGITS))}${ARCSEC_UNIT}`,
        `${width}${SIZE_JOINER}${height} ${SIZE_UNIT}`,
        ...(buildsFirst ? [BUILDS_FIRST_SUFFIX] : []),
    ].join(PART_SEPARATOR);
}
