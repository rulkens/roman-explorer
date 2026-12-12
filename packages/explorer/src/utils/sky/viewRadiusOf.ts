import type { OverlayView } from '../../@types/overlay/OverlayView';

/** Half the view diagonal in degrees; `fovDeg` spans the width, the height follows the aspect. */
export function viewRadiusOf({ fovDeg, size }: OverlayView): number {
    return 0.5 * fovDeg * Math.hypot(1, size[1] / size[0]);
}
