import type { LevelManifest } from '@roman-explorer/data/@types/levels/LevelManifest';
import type { OverlayView } from '../../@types/overlay/OverlayView';

/** The coarsest level whose pixel is no bigger than a device pixel (≤, so an exact match stays coarse), clamped to the pyramid. */
export function targetLevel(
    { wcs, levels }: LevelManifest,
    { fovDeg, size, dpr }: OverlayView,
): number {
    const screenPx = fovDeg / (size[0] * dpr);
    const corePx = Math.sqrt(Math.abs(wcs.cd[0] * wcs.cd[3] - wcs.cd[1] * wcs.cd[2]));
    const level = Math.floor(Math.log2(screenPx / corePx) + 1e-9);
    return Math.min(Math.max(level, 0), levels - 1);
}
