import type { LevelImage } from '@roman-explorer/data/@types/levels/LevelImage';
import type { LevelManifest } from '@roman-explorer/data/@types/levels/LevelManifest';
import { histogramPercentile } from '@roman-explorer/data/utils/levels/histogramPercentile';
import { makeTangentProjector } from '@roman-explorer/data/geometry/makeTangentProjector';
import { tanPixelToSky } from '@roman-explorer/data/geometry/tanPixelToSky';
import { toUnitVector } from '@roman-explorer/data/geometry/toUnitVector';
import type { FilterId } from '@roman-explorer/shared/@types/filters/FilterId';
import type { Vec3 } from '@roman-explorer/shared/@types/math/Vec3';
import type { BackgroundPlane } from '../../@types/mosaic/BackgroundPlane';
import type { MeasuredPools } from '../../@types/mosaic/MeasuredPools';
import { sigmaMedians } from '../levels/sigmaMedians';
import { edgeSamples } from './edgeSamples';
import { fitPlane } from './fitPlane';
import { ARCMIN_PER_RAD, PLANE_START_SIGMAS } from './seams.constants';

/**
 * Each filter's background plane from its coadds' edge bins, less their seam offsets, about the mean direction of
 * every sampled coadd's centre. The fit starts from bins under the pooled p50 + PLANE_START_SIGMAS σ₀ (no cut where
 * the filter has no histogram or σ). A filter whose kept bins can't fix a plane gets none.
 */
export function backgroundPlanes(
    manifests: LevelManifest[],
    edges: Record<string, LevelImage>,
    offsets: Record<string, number>,
    pools: MeasuredPools,
): Record<FilterId, BackgroundPlane> {
    const sampled = manifests.filter((m) => m.coadd.fileSetName in edges);
    if (sampled.length === 0) return {};
    const sum = sampled.reduce<Vec3>(
        (s, { wcs, corePx }) => {
            const v = toUnitVector(...tanPixelToSky(wcs, [(corePx - 1) / 2, (corePx - 1) / 2]));
            return [s[0] + v[0], s[1] + v[1], s[2] + v[2]];
        },
        [0, 0, 0],
    );
    const norm = Math.hypot(...sum);
    const centre: Vec3 = [sum[0] / norm, sum[1] / norm, sum[2] / norm];
    const project = makeTangentProjector(centre);
    const planes: Record<FilterId, BackgroundPlane> = {};
    for (const filter of new Set(sampled.map((m) => m.filter))) {
        const histogram = pools.stats[filter];
        const sigma0 = sigmaMedians(pools.sigmas[filter] ?? [])[0];
        const cut =
            histogram && Number.isFinite(sigma0)
                ? histogramPercentile(histogram, 50) + PLANE_START_SIGMAS * sigma0
                : Infinity;
        const rows = sampled
            .filter((m) => m.filter === filter)
            .flatMap((m) =>
                edgeSamples(m, edges[m.coadd.fileSetName], offsets[m.coadd.fileSetName] ?? 0),
            )
            .flatMap(({ direction, value }): Vec3[] => {
                const at = project(direction);
                return at && value <= cut
                    ? [[at[0] * ARCMIN_PER_RAD, at[1] * ARCMIN_PER_RAD, value]]
                    : [];
            });
        const coefficients = fitPlane(rows);
        if (coefficients) planes[filter] = { centre, coefficients };
    }
    return planes;
}
