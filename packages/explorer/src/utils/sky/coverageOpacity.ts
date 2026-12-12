import { COVERAGE_GONE_RADIUS_DEG, OUTLINE_MAX_RADIUS_DEG } from './sky.constants';

/**
 * How much of the coverage MOC's full opacity to show, 0 to 1. The MOC hides the sky under the
 * outlines, so once the view's skycells are loaded it fades linearly from full at
 * OUTLINE_MAX_RADIUS_DEG to nothing at COVERAGE_GONE_RADIUS_DEG. Until they load, or when
 * outlines are off, it stays full: the MOC is then all there is to see.
 */
export function coverageOpacity(radiusDeg: number, viewLoaded: boolean): number {
    if (radiusDeg > OUTLINE_MAX_RADIUS_DEG || !viewLoaded) return 1;
    const span = OUTLINE_MAX_RADIUS_DEG - COVERAGE_GONE_RADIUS_DEG;
    return Math.min(1, Math.max(0, (radiusDeg - COVERAGE_GONE_RADIUS_DEG) / span));
}
