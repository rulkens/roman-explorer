import { createSlice } from '@reduxjs/toolkit';
import type { PayloadAction } from '@reduxjs/toolkit';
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
        exportStarted(state, action: PayloadAction<{ total: number; bands: number }>) {
            state.job = { kind: 'running', done: 0, ...action.payload };
        },
        exportProgressed(state, action: PayloadAction<{ done: number }>) {
            if (state.job.kind === 'running') state.job.done = action.payload.done;
        },
        exportFinished(state, action: PayloadAction<{ target: string; files: string[] }>) {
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
