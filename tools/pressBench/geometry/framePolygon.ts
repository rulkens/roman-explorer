import type { Vec2 } from '@roman-explorer/shared/@types/math/Vec2';
import type { Vec4 } from '@roman-explorer/shared/@types/math/Vec4';
import type { TanWcs } from '../@types/TanWcs';
import { tanToSky } from './tanToSky';

/** The sky outline of `rect` (fractions of the image, y down): the area selection the bench draws. */
export function framePolygon(wcs: TanWcs, size: Vec2, [x0, y0, x1, y1]: Vec4): Vec2[] {
    const corners: Vec2[] = [
        [x0, y0],
        [x1, y0],
        [x1, y1],
        [x0, y1],
    ];
    return corners.map(([fx, fy]) => tanToSky(wcs, [fx * size[0], fy * size[1]]));
}
