import type { Vec2 } from '@roman-explorer/shared/@types/math/Vec2';
import type { Region } from '../../@types/skycells/Region';
import { DEG } from '../../skycells.constants';
import { dot } from '../geometry/dot';
import { sphericalCap } from '../geometry/sphericalCap';
import { toUnitVector } from '../geometry/toUnitVector';

/** The first region, in file order, whose disc holds the skycell's centre ([ra, dec] deg corners); null if none does. */
export function regionOf(corners: Vec2[], regions: Region[]): Region | null {
    const centre = sphericalCap(corners)?.centre;
    if (!centre) return null;
    return (
        regions.find(
            (region) =>
                Math.acos(Math.min(1, dot(centre, toUnitVector(...region.centre)))) <=
                region.radiusDeg * DEG,
        ) ?? null
    );
}
