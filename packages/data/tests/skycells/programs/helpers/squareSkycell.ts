import type { Skycell } from '../../../../src/@types/skycells/Skycell';

/** A skycell `side` degrees square about (ra, dec), with one coadd per filter named `<name>_<filter>`. */
export function squareSkycell(
    name: string,
    ra: number,
    dec: number,
    filters: readonly string[] = ['F158'],
    side = 0.0767,
): Skycell {
    const h = side / 2;
    const dRa = h / Math.cos((dec * Math.PI) / 180);
    return {
        name,
        corners: [
            [ra - dRa, dec - h],
            [ra + dRa, dec - h],
            [ra + dRa, dec + h],
            [ra - dRa, dec + h],
        ],
        programs: [{ id: 1, title: 'P1' }],
        filters: filters.map((filter) => ({
            filter,
            fileSetName: `${name}_${filter.toLowerCase()}`,
            program: 1,
            exposureTime: 100,
            hasPreview: false,
        })),
    };
}
