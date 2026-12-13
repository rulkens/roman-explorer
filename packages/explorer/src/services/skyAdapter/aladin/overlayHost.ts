import type { AladinInstance } from 'aladin-lite';
import type { OverlayHost } from '../../../@types/overlay/OverlayHost';

/**
 * The overlay's seat in Aladin. Before the catalog canvas, with no z-index: the survey stays below it, Aladin's
 * outlines and UI above. Sized by `view.width/height`, not the div: Aladin floors its div's CSS size.
 */
export function makeOverlayHost(aladin: AladinInstance): OverlayHost {
    return {
        insertCanvas(canvas) {
            aladin.view.catalogCanvas.before(canvas);
        },
        readView() {
            const { width, height } = aladin.view;
            return {
                centre: aladin.getRaDec(),
                fovDeg: aladin.getFov()[0],
                rotationDeg: aladin.getRotation(),
                size: [width, height],
                dpr: devicePixelRatio,
            };
        },
    };
}
