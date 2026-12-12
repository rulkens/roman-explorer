import type { LevelManifest } from '@roman-explorer/data/@types/levels/LevelManifest';

export function manifestAt(
    name: string,
    dx: number,
    dy: number,
    filter = 'F158',
    crval = 10,
): LevelManifest {
    return {
        coadd: { fileSetName: name },
        filter,
        wcs: { crval: [crval, 20], crpix: [5000 + dx, 5000 + dy], cd: [-1e-5, 0, 0, 1e-5] },
    } as unknown as LevelManifest;
}
