import type { Skycell } from '@roman-explorer/data/skycells/Skycell';
import type { FilterId } from '@roman-explorer/shared/@types/filters/FilterId';
import type { Vec3 } from '@roman-explorer/shared/@types/math/Vec3';
import type { MixLayer } from '@roman-explorer/shared/@types/processingRecipe/MixLayer';
import type { ExportDraft } from '../../../@types/mosaic/export/job/ExportDraft';
import type { ExportRequest } from '../../../@types/mosaic/export/ExportRequest';
import type { Selection } from '../../../@types/selection/Selection';
import { planMosaic } from '../planMosaic';
import { toScene } from '../toScene';
import { encoderFor } from './encoding/encoderFor';
import { stackLayers } from './encoding/stackLayers';
import { planExport } from './planExport';
import { selectionOutline } from './selectionOutline';
import { exportLevels } from './view/exportLevels';

/**
 * What exporting the selection would take, for the estimate and the saga's freeze alike; null where an export cannot
 * start: no pixel scale yet, no outline, or an area past the mosaic cap.
 */
export function freezeExport(
    request: ExportRequest,
    selection: Selection,
    skycells: Skycell[],
    mix: MixLayer[],
    colours: Record<FilterId, Vec3>,
    pixelDeg: number | null,
): ExportDraft | null {
    const filters = mix.map(({ filter }) => filter);
    const mosaic = planMosaic(skycells, filters);
    const outline = selectionOutline(selection, skycells);
    if (pixelDeg === null || mosaic.status !== 'ok' || outline.length === 0) return null;
    const plan = planExport(request, outline, pixelDeg, filters);
    return {
        plan,
        encoder: encoderFor(plan, stackLayers(plan, colours)),
        filters,
        scene: toScene(mosaic),
        levels: exportLevels(outline, pixelDeg, mosaic.coldBuildLevel),
    };
}
