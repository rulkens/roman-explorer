import type { Skycell } from '../../../@types/skycells/Skycell';
import { DEG } from '../../../skycells.constants';
import { dot } from '../../geometry/dot';
import { sphericalCap } from '../../geometry/sphericalCap';

/**
 * Skycells joined into fields: two cells whose centres are within `linkDeg` share a field, and so on
 * transitively (union-find). Centres are hashed into cubes of side `linkDeg` (radians) on the unit
 * vector, so each cell only meets the 27 cubes around it; RA wrap and the poles need no case.
 * Largest field first.
 */
export function groupFields(skycells: readonly Skycell[], linkDeg: number): Skycell[][] {
    const centres = skycells.map((cell) => sphericalCap(cell.corners)!.centre);
    const side = linkDeg * DEG;
    const minDot = Math.cos(side);
    const parent = centres.map((_, i) => i);
    const root = (i: number): number => {
        while (parent[i] !== i) i = parent[i] = parent[parent[i]];
        return i;
    };
    const cubes = new Map<string, number[]>();
    const cubeOf = (v: readonly number[]) => v.map((x) => Math.floor(x / side));
    centres.forEach((v, i) => {
        const key = cubeOf(v).join();
        const cube = cubes.get(key);
        if (cube) cube.push(i);
        else cubes.set(key, [i]);
    });
    centres.forEach((v, i) => {
        const [cx, cy, cz] = cubeOf(v);
        for (let dx = -1; dx <= 1; dx++)
            for (let dy = -1; dy <= 1; dy++)
                for (let dz = -1; dz <= 1; dz++)
                    for (const j of cubes.get([cx + dx, cy + dy, cz + dz].join()) ?? [])
                        if (j > i && dot(v, centres[j]) >= minDot) parent[root(i)] = root(j);
    });
    const fields = new Map<number, Skycell[]>();
    skycells.forEach((cell, i) => {
        const field = fields.get(root(i));
        if (field) field.push(cell);
        else fields.set(root(i), [cell]);
    });
    return [...fields.values()].sort((a, b) => b.length - a.length);
}
