import type { Vec2 } from '@roman-explorer/shared/@types/math/Vec2';
import type { Vec4 } from '@roman-explorer/shared/@types/math/Vec4';
import type { PressView } from '../@types/PressView';
import type { TanWcs } from '../@types/TanWcs';
import { positionAngle } from './positionAngle';
import { tanToSky } from './tanToSky';

/**
 * The view centred on `rect` (fractions of the image, y down) that spans its width. North turns across a wide
 * image, so the rotation is measured at the rect's centre: the image's up points to position angle −rotation.
 */
export function frameView(wcs: TanWcs, size: Vec2, rect: Vec4): PressView {
    const centre: Vec2 = [((rect[0] + rect[2]) / 2) * size[0], ((rect[1] + rect[3]) / 2) * size[1]];
    const [ra, dec] = tanToSky(wcs, centre);
    const up = tanToSky(wcs, [centre[0], centre[1] - 1]);
    const rotation = -positionAngle([ra, dec], up);
    return {
        ra,
        dec,
        fovDeg: (rect[2] - rect[0]) * size[0] * wcs.scaleDeg,
        rotationDeg: rotation <= -180 ? rotation + 360 : rotation,
    };
}
