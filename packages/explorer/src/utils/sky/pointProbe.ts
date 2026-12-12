import type { SkyPolygon } from '../../@types/sky/SkyPolygon';
import { POINT_PROBE_RADIUS_DEG } from '../selection/selection.constants';

/** A triangle around one sky point, small enough that overlapping it means containing the point. */
export function pointProbe(ra: number, dec: number): SkyPolygon {
    const r = POINT_PROBE_RADIUS_DEG;
    return [
        [ra, dec + r],
        [ra - r, dec - r],
        [ra + r, dec - r],
    ];
}
