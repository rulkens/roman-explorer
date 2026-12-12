import { COVERAGE_GONE_RADIUS_DEG, OUTLINE_MAX_RADIUS_DEG } from './sky.constants';

/**
 * Share of the coverage MOC's full opacity. The MOC hides the sky under the outlines, so once the
 * view's skycells load it fades from full at OUTLINE_MAX_RADIUS_DEG to none at
 * COVERAGE_GONE_RADIUS_DEG; until then it is all there is to see.
 */
export function coverageOpacity(radiusDeg: number, viewLoaded: boolean): number {
    if (radiusDeg > OUTLINE_MAX_RADIUS_DEG || !viewLoaded) return 1;
    const span = OUTLINE_MAX_RADIUS_DEG - COVERAGE_GONE_RADIUS_DEG;
    return Math.min(1, Math.max(0, (radiusDeg - COVERAGE_GONE_RADIUS_DEG) / span));
}
