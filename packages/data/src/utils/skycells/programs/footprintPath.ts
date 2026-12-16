import type { Vec2 } from '@roman-explorer/shared/@types/math/Vec2';
import type { Vec3 } from '@roman-explorer/shared/@types/math/Vec3';
import type { Footprint } from '../../../@types/programs/Footprint';
import type { Skycell } from '../../../@types/skycells/Skycell';
import { makeTangentProjector } from '../../geometry/makeTangentProjector';
import { toUnitVector } from '../../geometry/toUnitVector';
import { FOOTPRINT_MAX_CELLS } from './programs.constants';

/**
 * A field's footprint as filled grid cells. Corners are projected gnomonically about `centre`
 * and flipped to screen axes (x = −xi: east left; y = −eta: north up). The cell is the larger of
 * half a skycell and the extent / FOOTPRINT_MAX_CELLS. A cell fills when a skycell's projected
 * box covers its centre, or when it holds the skycell's centre (a skycell smaller than a cell).
 */
export function footprintPath(skycells: readonly Skycell[], centre: Vec3): Footprint {
    const project = makeTangentProjector(centre);
    const boxes = skycells.map((cell) => {
        const points = cell.corners.map(([ra, dec]) => project(toUnitVector(ra, dec))!);
        const xs = points.map(([xi]) => -xi);
        const ys = points.map(([, eta]) => -eta);
        return {
            x0: Math.min(...xs),
            x1: Math.max(...xs),
            y0: Math.min(...ys),
            y1: Math.max(...ys),
        };
    });
    const minX = Math.min(...boxes.map((b) => b.x0));
    const minY = Math.min(...boxes.map((b) => b.y0));
    const width = Math.max(...boxes.map((b) => b.x1)) - minX;
    const height = Math.max(...boxes.map((b) => b.y1)) - minY;
    const meanSide =
        boxes.reduce((sum, b) => sum + Math.max(b.x1 - b.x0, b.y1 - b.y0), 0) / boxes.length;
    const cell = Math.max(meanSide / 2, Math.max(width, height) / FOOTPRINT_MAX_CELLS);
    const size: Vec2 = [
        Math.min(FOOTPRINT_MAX_CELLS, Math.max(1, Math.ceil(width / cell))),
        Math.min(FOOTPRINT_MAX_CELLS, Math.max(1, Math.ceil(height / cell))),
    ];
    const clampCol = (i: number) => Math.min(size[0] - 1, Math.max(0, i));
    const clampRow = (j: number) => Math.min(size[1] - 1, Math.max(0, j));
    const filled = new Set<number>();
    for (const b of boxes) {
        const i0 = Math.ceil((b.x0 - minX) / cell - 0.5);
        const i1 = Math.floor((b.x1 - minX) / cell - 0.5);
        const j0 = Math.ceil((b.y0 - minY) / cell - 0.5);
        const j1 = Math.floor((b.y1 - minY) / cell - 0.5);
        for (let j = j0; j <= j1; j++)
            for (let i = i0; i <= i1; i++) filled.add(clampRow(j) * size[0] + clampCol(i));
        const ci = clampCol(Math.floor(((b.x0 + b.x1) / 2 - minX) / cell));
        const cj = clampRow(Math.floor(((b.y0 + b.y1) / 2 - minY) / cell));
        filled.add(cj * size[0] + ci);
    }
    const runs: string[] = [];
    for (let j = 0; j < size[1]; j++) {
        for (let i = 0; i < size[0]; i++) {
            if (!filled.has(j * size[0] + i)) continue;
            let n = 1;
            while (i + n < size[0] && filled.has(j * size[0] + i + n)) n++;
            runs.push(`M${i} ${j}h${n}v1h-${n}z`);
            i += n;
        }
    }
    return { size, path: runs.join('') };
}
