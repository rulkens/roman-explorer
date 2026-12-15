import type { LevelManifest } from '@roman-explorer/data/@types/levels/LevelManifest';
import { pixelScaleDeg } from '@roman-explorer/data/geometry/pixelScaleDeg';
import type { OverlayView } from '../../@types/overlay/OverlayView';
import { LEVEL_LOG2_EPSILON } from './levels.constants';

/**
 * The coarsest level whose pixel is no bigger than a device pixel (≤, so an exact match stays coarse), within the
 * pyramid.
 */
export function targetLevel(
    { wcs, levels }: LevelManifest,
    { fovDeg, size, dpr }: OverlayView,
): number {
    const screenPx = fovDeg / (size[0] * dpr);
    const level = Math.floor(Math.log2(screenPx / pixelScaleDeg(wcs.cd)) + LEVEL_LOG2_EPSILON);
    return Math.min(Math.max(level, 0), levels - 1);
}
