import type { ExportJobState } from '../../@types/mosaic/export/ExportJobState';
import type { ExportRequest } from '../../@types/mosaic/export/ExportRequest';
import type { RootState } from '../../@types/store/RootState';

export function selectExportRequest(state: RootState): ExportRequest {
    return state.export.request;
}

export function selectExportJob(state: RootState): ExportJobState {
    return state.export.job;
}
