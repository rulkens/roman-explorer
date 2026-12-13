import type { LevelManifest } from '@roman-explorer/data/@types/levels/LevelManifest';
import type { SeamLine } from '../../@types/SeamLine';
import { cellName } from './cellName';

/** The borders between a coadd's level-`level` chunks: every chunkPx level pixels, in core pixels (a level-L
 * pixel edge e is core pixel edge e * 2^L - 0.5). */
export function chunkBorders(
    { wcs, corePx, chunkPx, coadd }: LevelManifest,
    level: number,
): SeamLine[] {
    const step = chunkPx * 2 ** level;
    const [e, f] = [-0.5, corePx - 0.5];
    const lines: SeamLine[] = [];
    for (let c = step - 0.5; c < f; c += step) {
        const name = `${cellName(coadd.fileSetName)} L${level}`;
        lines.push({ name: `${name} x=${c}`, wcs, from: [c, e], to: [c, f], inward: [-1, 0] });
        lines.push({ name: `${name} y=${c}`, wcs, from: [e, c], to: [f, c], inward: [0, -1] });
    }
    return lines;
}
