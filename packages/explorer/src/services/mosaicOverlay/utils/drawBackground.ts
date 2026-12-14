import { makeTangentProjector } from '@roman-explorer/data/geometry/makeTangentProjector';
import { tanPixelToSky } from '@roman-explorer/data/geometry/tanPixelToSky';
import { toUnitVector } from '@roman-explorer/data/geometry/toUnitVector';
import { levelChunkSides } from '@roman-explorer/data/utils/levels/levelChunkSides';
import type { Vec2 } from '@roman-explorer/shared/@types/math/Vec2';
import type { Vec3 } from '@roman-explorer/shared/@types/math/Vec3';
import type { MosaicDisplay } from '../../../@types/mosaic/display/MosaicDisplay';
import { ARCMIN_PER_RAD } from '../../../utils/seams/seams.constants';
import type { DrawSource } from '../@types/DrawSource';

/**
 * What a draw subtracts as its background (OverlayDraw): (constant, d/du, d/dv) over the chunk's interior uv about
 * its centre. The constant is the coadd's seam offset plus its filter's plane at the chunk centre less c0; the slopes
 * are the plane's gradient through the chunk's WCS, one core pixel along x and y, times the interior's span. c0 stays
 * in the data: it is the sky itself, which the stretch's measured sky (raw percentiles) still expects.
 */
export function drawBackground(display: MosaicDisplay, { coadd, chunk }: DrawSource): Vec3 {
    const offset = display.offsets[coadd.ref.fileSetName] ?? 0;
    const plane = display.planes[chunk.manifest.filter];
    if (!plane) return [offset, 0, 0];
    const { wcs, chunkPx, corePx } = chunk.manifest;
    const { level, cx, cy } = chunk.key;
    const sides = levelChunkSides(corePx, chunkPx, level);
    const span: Vec2 = [sides[cx] * 2 ** level, sides[cy] * 2 ** level];
    const centre: Vec2 = [
        cx * chunkPx * 2 ** level + span[0] / 2 - 0.5,
        cy * chunkPx * 2 ** level + span[1] / 2 - 0.5,
    ];
    const project = makeTangentProjector(plane.centre);
    const [, a, b] = plane.coefficients;
    const tilt = (pixel: Vec2) => {
        const at = project(toUnitVector(...tanPixelToSky(wcs, pixel)));
        return at ? (a * at[0] + b * at[1]) * ARCMIN_PER_RAD : 0;
    };
    const here = tilt(centre);
    return [
        offset + here,
        (tilt([centre[0] + 1, centre[1]]) - here) * span[0],
        (tilt([centre[0], centre[1] + 1]) - here) * span[1],
    ];
}
