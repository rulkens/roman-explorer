import { createSelector } from '@reduxjs/toolkit';
import type { ExportEstimate } from '../../../@types/mosaic/export/estimate/ExportEstimate';
import { encoderFor } from '../../../utils/mosaic/export/encoding/encoderFor';
import { exportProblem } from '../../../utils/mosaic/export/encoding/exportProblem';
import { planExport } from '../../../utils/mosaic/export/planExport';
import { selectionOutline } from '../../../utils/mosaic/export/selectionOutline';
import { stackLayers } from '../../../utils/mosaic/export/stackLayers';
import { exportLevels } from '../../../utils/mosaic/export/view/exportLevels';
import { planMosaic } from '../../../utils/mosaic/planMosaic';
import { selectExportRequest } from '../../export/selectors';
import { selectAreaPixelDeg } from '../../mosaic/selectors/selectAreaPixelDeg';
import { selectCurrentSelection } from '../../selection/selectors';
import { selectAreaColours } from './selectAreaColours';
import { selectAreaMix } from './selectAreaMix';
import { selectAreaSkycells } from './selectAreaSkycells';

/**
 * What exporting the selected area would write, null where an export could not start at all (the saga's freeze
 * refuses the same cases): no pixel scale yet, no filters, no outline, or an area past the mosaic cap.
 */
export const selectExportEstimate = createSelector(
    [
        selectExportRequest,
        selectCurrentSelection,
        selectAreaSkycells,
        selectAreaMix,
        selectAreaColours,
        selectAreaPixelDeg,
    ],
    (request, selection, skycells, mix, colours, pixelDeg): ExportEstimate | null => {
        const filters = mix.map(({ filter }) => filter);
        const mosaic = planMosaic(skycells, filters);
        const outline = selectionOutline(selection, skycells);
        if (pixelDeg === null || mosaic.status !== 'ok' || outline.length === 0) return null;
        const plan = planExport(request, outline, pixelDeg, filters);
        const layers = filters.map((filter) => ({ filter, rgb: colours[filter] }));
        const { files } = encoderFor(plan, stackLayers(plan, colours));
        return {
            plan,
            files,
            problem: exportProblem(plan, files),
            levels: exportLevels(outline, pixelDeg, mosaic.finestLevel),
            mix: layers,
        };
    },
);
