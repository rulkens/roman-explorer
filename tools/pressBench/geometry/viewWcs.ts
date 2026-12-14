import type { Vec2 } from '@roman-explorer/shared/@types/math/Vec2';
import type { PressView } from '../@types/PressView';
import type { TanWcs } from '../@types/TanWcs';

/** A view over an image of `size` px as a TAN placement: the view's centre at the image's centre. */
export function viewWcs(view: PressView, size: Vec2): TanWcs {
    return {
        refSky: [view.ra, view.dec],
        refPx: [size[0] / 2, size[1] / 2],
        scaleDeg: view.fovDeg / size[0],
        rotationDeg: view.rotationDeg,
    };
}
