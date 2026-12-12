import type { LevelManifest } from '@roman-explorer/data/@types/levels/LevelManifest';
import { tanPixelToSky } from '@roman-explorer/data/geometry/tanPixelToSky';
import { EDGE_SIDES } from '@roman-explorer/data/utils/levels/levels.constants';
import type { Vec2 } from '@roman-explorer/shared/@types/math/Vec2';
import { neighbourPairs } from '../../../../packages/explorer/src/utils/seams/neighbourPairs';
import { OPPOSITE_SIDE } from '../../../../packages/explorer/src/utils/seams/seams.constants';
import type { SeamGeometry } from '../../@types/SeamGeometry';
import { REGION_TOWARD_CORNER } from '../../seamCheck.constants';
import { cellName } from './cellName';
import { sideLine } from './sideLine';

/** The block's shared boundaries are the app's own neighbour pairs; a side no pair claims is an outer edge. */
export function seamGeometry(cells: LevelManifest[]): SeamGeometry {
    const pairs = neighbourPairs(cells);
    const byName = new Map(cells.map((m) => [m.coadd.fileSetName, m]));
    const boundaries = pairs.map(({ a, b, side }) =>
        sideLine(byName.get(a)!, side, `${cellName(a)}|${cellName(b)}`),
    );
    const claimed = new Set(
        pairs.flatMap(({ a, b, side }) => [`${a} ${side}`, `${b} ${OPPOSITE_SIDE[side]}`]),
    );
    const outer = cells.flatMap((m) =>
        EDGE_SIDES.filter((side) => !claimed.has(`${m.coadd.fileSetName} ${side}`)).map((side) =>
            sideLine(m, side, `${cellName(m.coadd.fileSetName)} ${side}`),
        ),
    );
    // Each core's centre pixel; a 2x2 block's corner is their mean (0.1 deg across: no wrap, no curvature to speak of).
    const centres = cells.map((m) =>
        tanPixelToSky(m.wcs, [(m.corePx - 1) / 2, (m.corePx - 1) / 2]),
    );
    const corner = [0, 1].map(
        (k) => centres.reduce((sum, c) => sum + c[k], 0) / centres.length,
    ) as Vec2;
    const regions = centres.map(
        (c): Vec2 => [0, 1].map((k) => c[k] + REGION_TOWARD_CORNER * (corner[k] - c[k])) as Vec2,
    );
    return { cells, boundaries, outer, corner, regions };
}
