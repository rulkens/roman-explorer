import type { LevelImage } from '@roman-explorer/data/@types/levels/LevelImage';
import type { LevelManifest } from '@roman-explorer/data/@types/levels/LevelManifest';
import { EDGE_SIDES } from '@roman-explorer/data/utils/levels/levels.constants';
import { tanPixelToSky } from '@roman-explorer/data/geometry/tanPixelToSky';
import { toUnitVector } from '@roman-explorer/data/geometry/toUnitVector';
import type { EdgeSample } from '../../@types/mosaic/EdgeSample';

/**
 * Every finite bin of a coadd's edges file, placed on the sky. The layout is `cutEdges`': row blocks in EDGE_SIDES
 * order, x strips transposed, cut from the full array, whose border of (full − corePx) / 2 the core WCS starts after.
 * A bin's centre is (bin − 1) / 2 past its first pixel.
 */
export function edgeSamples(
    manifest: LevelManifest,
    edges: LevelImage,
    offset: number,
): EdgeSample[] {
    const bin = manifest.edgeBin;
    const full = edges.width * bin;
    const crop = (full - manifest.corePx) / 2;
    const block = edges.height / EDGE_SIDES.length;
    const samples: EdgeSample[] = [];
    EDGE_SIDES.forEach((side, k) => {
        const isX = side === 'xLow' || side === 'xHigh';
        const start = side === 'xLow' || side === 'yLow' ? 0 : full - block * bin;
        for (let i = 0; i < block; i++) {
            for (let j = 0; j < edges.width; j++) {
                const value = edges.data[(k * block + i) * edges.width + j];
                if (!Number.isFinite(value)) continue;
                const across = start + i * bin + (bin - 1) / 2 - crop;
                const along = j * bin + (bin - 1) / 2 - crop;
                const sky = tanPixelToSky(manifest.wcs, isX ? [across, along] : [along, across]);
                samples.push({ direction: toUnitVector(sky[0], sky[1]), value: value - offset });
            }
        }
    });
    return samples;
}
