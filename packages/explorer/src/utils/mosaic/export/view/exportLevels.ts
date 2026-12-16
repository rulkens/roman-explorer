import { LEVEL_COUNT } from '@roman-explorer/data/utils/levels/levels.constants';
import type { Vec2 } from '@roman-explorer/shared/@types/math/Vec2';
import type { ExportLevel } from '../../../../@types/mosaic/export/estimate/ExportLevel';
import { exportFrame } from '../exportFrame';
import { ARCSEC_PER_DEG } from '../../../display/frame/frame.constants';

/** Every level the select offers, each with the pixel scale and frame it would export; finer than `coldBuildLevel` builds first. */
export function exportLevels(
    outline: Vec2[],
    pixelDeg: number,
    coldBuildLevel: number,
): ExportLevel[] {
    return Array.from({ length: LEVEL_COUNT }, (_, level) => ({
        level,
        arcsecPerPx: pixelDeg * ARCSEC_PER_DEG * 2 ** level,
        size: exportFrame(outline, pixelDeg, level).size,
        buildsFirst: level < coldBuildLevel,
    }));
}
