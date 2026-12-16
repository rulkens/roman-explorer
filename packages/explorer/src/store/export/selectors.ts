import type { ExportJobState } from '../../@types/mosaic/export/ExportJobState';
import type { ExportRequest } from '../../@types/mosaic/export/ExportRequest';
import type { RootState } from '../../@types/store/RootState';

export function selectExportRequest(state: RootState): ExportRequest {
    return state.export.request;
}

export function selectExportJob(state: RootState): ExportJobState {
    return state.export.job;
}

/** An export is under way, opening, running or finishing: its line and the frozen form stay until it ends. */
export function selectExportBusy(state: RootState): boolean {
    const { kind } = state.export.job;
    return kind === 'opening' || kind === 'running' || kind === 'finishing';
}
