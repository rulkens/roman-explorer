import type { Skycell } from '@roman-explorer/data/skycells/Skycell';
import type { Vec2 } from '@roman-explorer/shared/@types/math/Vec2';
import type { Selection } from '../../../@types/selection/Selection';
import { densifyPolygon } from '../../sky/densifyPolygon';
import { EXPORT_EDGE_SAMPLES } from './export.constants';

/**
 * The points an export frame must hold: a drawn area's polygon densified along its edges (they bow past the corners
 * near a pole), every picked skycell's corners (a 0.14° cell bows far under a px), or none.
 */
export function selectionOutline(selection: Selection, skycells: Skycell[]): Vec2[] {
    switch (selection.kind) {
        case 'area':
            return densifyPolygon(selection.polygon, EXPORT_EDGE_SAMPLES);
        case 'skycells':
            return skycells.flatMap((cell) => cell.corners);
        case 'none':
            return [];
    }
}
