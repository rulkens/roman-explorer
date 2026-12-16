import { createSlice } from '@reduxjs/toolkit';
import type { PayloadAction } from '@reduxjs/toolkit';
import type { ExportDelivery } from '../../@types/mosaic/export/files/ExportDelivery';
import type { ExportRequest } from '../../@types/mosaic/export/ExportRequest';
import { EXPORT_INITIAL_STATE } from './export.constants';

export const exportSlice = createSlice({
    name: 'export',
    initialState: EXPORT_INITIAL_STATE,
    reducers: {
        exportRequestChanged(state, action: PayloadAction<Partial<ExportRequest>>) {
            Object.assign(state.request, action.payload);
        },
        exportOpening(state) {
            state.job = { kind: 'opening' };
        },
        exportStarted(state, action: PayloadAction<{ total: number; coadds: number }>) {
            state.job = { kind: 'running', ready: 0, done: 0, ...action.payload };
        },
        exportPrepared(state, action: PayloadAction<{ ready: number }>) {
            if (state.job.kind === 'running') state.job.ready = action.payload.ready;
        },
        exportProgressed(state, action: PayloadAction<{ done: number }>) {
            if (state.job.kind === 'running') state.job.done = action.payload.done;
        },
        exportFinishing(state, action: PayloadAction<{ delivery: ExportDelivery }>) {
            state.job = { kind: 'finishing', ...action.payload };
        },
        exportFinished(
            state,
            action: PayloadAction<{ target: string; files: string[]; delivery: ExportDelivery }>,
        ) {
            state.job = { kind: 'done', ...action.payload };
        },
        exportCancelled(state) {
            state.job = { kind: 'cancelled' };
        },
        exportFailed(state, action: PayloadAction<{ message: string }>) {
            state.job = { kind: 'failed', message: action.payload.message };
        },
        exportDismissed(state) {
            state.job = { kind: 'idle' };
        },
    },
});
