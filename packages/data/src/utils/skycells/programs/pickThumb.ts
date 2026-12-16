import type { Vec3 } from '@roman-explorer/shared/@types/math/Vec3';
import type { Skycell } from '../../../@types/skycells/Skycell';
import { dot } from '../../geometry/dot';
import { sphericalCap } from '../../geometry/sphericalCap';
import { THUMB_FILTER_ORDER } from './programs.constants';

/** The coadd whose thumbnail stands for a field: the most preferred filter it has, on the skycell nearest `centre`. */
export function pickThumb(skycells: readonly Skycell[], centre: Vec3): string | null {
    const closeness = new Map(
        skycells.map((c) => [c, dot(sphericalCap(c.corners)!.centre, centre)]),
    );
    for (const filter of THUMB_FILTER_ORDER) {
        const having = skycells.filter((c) => c.filters.some((f) => f.filter === filter));
        if (having.length === 0) continue;
        const nearest = having.reduce((a, b) => (closeness.get(b)! > closeness.get(a)! ? b : a));
        return nearest.filters.find((f) => f.filter === filter)!.fileSetName;
    }
    return null;
}
