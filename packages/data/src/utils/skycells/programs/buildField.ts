import type { ProgramField } from '../../../@types/programs/ProgramField';
import type { Skycell } from '../../../@types/skycells/Skycell';
import { DEG } from '../../../skycells.constants';
import { sphericalCap } from '../../geometry/sphericalCap';
import { toRaDec } from '../../geometry/toRaDec';
import { footprintPath } from './footprintPath';
import { pickThumb } from './pickThumb';
import { skycellAreaDeg2 } from './skycellAreaDeg2';
import {
    AREA_DECIMALS,
    COORD_DECIMALS,
    FOV_DECIMALS,
    FOV_MARGIN,
    MIN_FIELD_FOV_DEG,
} from './programs.constants';

const round = (value: number, decimals: number) => Number(value.toFixed(decimals));

/** One field's record: centre and view from the cap over every corner, area, filters, thumbnail and footprint. */
export function buildField(skycells: readonly Skycell[]): ProgramField {
    const cap = sphericalCap(skycells.flatMap((cell) => cell.corners))!;
    const [ra, dec] = toRaDec(cap.centre);
    const filters = new Set(skycells.flatMap((cell) => cell.filters.map((f) => f.filter)));
    const area = skycells.reduce((sum, cell) => sum + skycellAreaDeg2(cell.corners), 0);
    return {
        centre: [round(ra, COORD_DECIMALS), round(dec, COORD_DECIMALS)],
        fovDeg: round(
            Math.max(MIN_FIELD_FOV_DEG, (2 * cap.radius * FOV_MARGIN) / DEG),
            FOV_DECIMALS,
        ),
        skycells: skycells.length,
        areaDeg2: round(area, AREA_DECIMALS),
        filters: [...filters].sort(),
        thumb: pickThumb(skycells, cap.centre),
        footprint: footprintPath(skycells, cap.centre),
    };
}
