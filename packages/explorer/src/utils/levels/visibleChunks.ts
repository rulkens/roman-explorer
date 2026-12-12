import { dot } from '@roman-explorer/data/geometry/dot';
import { pixelScaleDeg } from '@roman-explorer/data/geometry/pixelScaleDeg';
import { tanPixelToSky } from '@roman-explorer/data/geometry/tanPixelToSky';
import { toUnitVector } from '@roman-explorer/data/geometry/toUnitVector';
import type { ChunkKey } from '@roman-explorer/data/@types/levels/ChunkKey';
import type { LevelManifest } from '@roman-explorer/data/@types/levels/LevelManifest';
import { DEG } from '@roman-explorer/data/skycells.constants';
import { levelChunkSides } from '@roman-explorer/data/utils/levels/levelChunkSides';
import type { OverlayView } from '../../@types/overlay/OverlayView';
import { viewRadiusOf } from '../sky/viewRadiusOf';

/** Chunks of one level whose bounding disc touches the view disc, nearest the view centre first. */
export function visibleChunks(
    manifest: LevelManifest,
    view: OverlayView,
    level: number,
): ChunkKey[] {
    const { wcs, corePx, chunkPx, coadd } = manifest;
    const scale = 2 ** level;
    const sides = levelChunkSides(corePx, chunkPx, level);
    const pixelDeg = pixelScaleDeg(wcs.cd);
    const centre = toUnitVector(view.centre[0], view.centre[1]);
    const viewRadius = viewRadiusOf(view);
    const found: ChunkKey[] = [];
    const distances = new Map<ChunkKey, number>();
    sides.forEach((h, cy) => {
        sides.forEach((w, cx) => {
            const x0 = cx * chunkPx;
            const y0 = cy * chunkPx;
            // Level-L pixel i spans level-0 pixels i·2^L − 0.5 … (i+1)·2^L − 0.5.
            const [ra, dec] = tanPixelToSky(wcs, [
                (x0 + w / 2) * scale - 0.5,
                (y0 + h / 2) * scale - 0.5,
            ]);
            const cosine = Math.min(1, dot(centre, toUnitVector(ra, dec)));
            const distance = Math.acos(cosine) / DEG;
            const chunkRadius = 0.5 * Math.hypot(w, h) * scale * pixelDeg;
            if (distance <= viewRadius + chunkRadius) {
                const key = { fileSetName: coadd.fileSetName, level, cx, cy };
                distances.set(key, distance);
                found.push(key);
            }
        });
    });
    return found.sort((a, b) => distances.get(a)! - distances.get(b)!);
}
