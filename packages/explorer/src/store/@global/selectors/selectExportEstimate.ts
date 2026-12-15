import { createSelector } from '@reduxjs/toolkit';
import type { ExportEstimate } from '../../../@types/mosaic/export/estimate/ExportEstimate';
import { exportProblem } from '../../../utils/mosaic/export/encoding/exportProblem';
import { freezeExport } from '../../../utils/mosaic/export/freezeExport';
import { selectExportRequest } from '../../export/selectors';
import { selectAreaPixelDeg } from '../../mosaic/selectors/selectAreaPixelDeg';
import { selectCurrentSelection } from '../../selection/selectors';
import { selectAreaColours } from './selectAreaColours';
import { selectAreaMix } from './selectAreaMix';
import { selectAreaSkycells } from './selectAreaSkycells';

/** What exporting the selected area would write, null where an export could not start (freezeExport says when). */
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
        const draft = freezeExport(request, selection, skycells, mix, colours, pixelDeg);
        if (!draft) return null;
        const { plan, encoder, levels } = draft;
        const { files } = encoder;
        return {
            plan,
            files,
            total: files.reduce((sum, { size }) => sum + size, 0),
            problem: exportProblem(plan, files),
            levels,
        };
    },
);
