import type { ChunkKey } from '@roman-explorer/data/@types/levels/ChunkKey';
import type { TanWcs } from '@roman-explorer/data/@types/levels/TanWcs';
import { tanPixelToSky } from '@roman-explorer/data/geometry/tanPixelToSky';
import { toUnitVector } from '@roman-explorer/data/geometry/toUnitVector';
import { levelChunkSides } from '@roman-explorer/data/utils/levels/levelChunkSides';
import type { Vec3 } from '@roman-explorer/shared/@types/math/Vec3';
import type { SkyMesh } from '../../../@types/overlay/SkyMesh';
import { meshFromSkyVectors } from './meshFromSkyVectors';

/**
 * The sky mesh of a chunk's interior (gutter excluded), `grid` quads a side. A level-L pixel edge
 * `e` is full-resolution pixel `e * 2^L - 0.5`; the last chunk of a level may be narrower than `chunkPx`.
 */
export function chunkMesh(
    wcs: TanWcs,
    key: ChunkKey,
    chunkPx: number,
    corePx: number,
    grid: number,
): SkyMesh {
    const scale = 2 ** key.level;
    const sides = levelChunkSides(corePx, chunkPx, key.level);
    const [width, height] = [sides[key.cx], sides[key.cy]];
    const vectors: Vec3[] = [];
    const uv: number[] = [];
    for (let j = 0; j <= grid; j++) {
        for (let i = 0; i <= grid; i++) {
            const x = (key.cx * chunkPx + (width * i) / grid) * scale - 0.5;
            const y = (key.cy * chunkPx + (height * j) / grid) * scale - 0.5;
            vectors.push(toUnitVector(...tanPixelToSky(wcs, [x, y])));
            uv.push(i / grid, j / grid);
        }
    }
    return meshFromSkyVectors(vectors, uv, grid);
}
