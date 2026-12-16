import { createAction } from '@reduxjs/toolkit';
import { exportSlice } from './exportSlice';

export const {
    exportRequestChanged,
    exportOpening,
    exportStarted,
    exportPrepared,
    exportProgressed,
    exportFinishing,
    exportFinished,
    exportCancelled,
    exportFailed,
    exportDismissed,
} = exportSlice.actions;

// The person's asks: exportSaga takes them; the slice keeps nothing of either.
export const exportRequested = createAction('export/exportRequested');
export const exportCancelRequested = createAction('export/exportCancelRequested');
