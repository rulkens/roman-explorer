import { dot } from '@roman-explorer/data/utils/geometry/dot';
import { tanPixelToSky } from '@roman-explorer/data/utils/geometry/tanPixelToSky';
import { toUnitVector } from '@roman-explorer/data/utils/geometry/toUnitVector';
import type { ChunkKey } from '@roman-explorer/data/@types/levels/ChunkKey';
import type { LevelManifest } from '@roman-explorer/data/@types/levels/LevelManifest';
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
    const levelPx = Math.ceil(corePx / scale);
    const perAxis = Math.ceil(levelPx / chunkPx);
    const pixelDeg = Math.sqrt(Math.abs(wcs.cd[0] * wcs.cd[3] - wcs.cd[1] * wcs.cd[2]));
    const centre = toUnitVector(view.centre[0], view.centre[1]);
    const viewRadius = viewRadiusOf(view);
    const found: ChunkKey[] = [];
    const distances = new Map<ChunkKey, number>();
    for (let cy = 0; cy < perAxis; cy++) {
        for (let cx = 0; cx < perAxis; cx++) {
            const x0 = cx * chunkPx;
            const y0 = cy * chunkPx;
            const w = Math.min(chunkPx, levelPx - x0);
            const h = Math.min(chunkPx, levelPx - y0);
            // Level-L pixel i spans level-0 pixels i·2^L − 0.5 … (i+1)·2^L − 0.5.
            const [ra, dec] = tanPixelToSky(wcs, [
                (x0 + w / 2) * scale - 0.5,
                (y0 + h / 2) * scale - 0.5,
            ]);
            const cosine = Math.min(1, dot(centre, toUnitVector(ra, dec)));
            const distance = Math.acos(cosine) * (180 / Math.PI);
            const chunkRadius = 0.5 * Math.hypot(w, h) * scale * pixelDeg;
            if (distance <= viewRadius + chunkRadius) {
                const key = { fileSetName: coadd.fileSetName, level, cx, cy };
                distances.set(key, distance);
                found.push(key);
            }
        }
    }
    return found.sort((a, b) => distances.get(a)! - distances.get(b)!);
}
