import type { ExportDelivery } from '../../../../@types/mosaic/export/files/ExportDelivery';

export const CANCEL_LABEL = 'Cancel export';
export const PROGRESS_LABEL = 'Export progress';
export const OPENING_TEXT = 'Opening files';
export const CANCELLED_TEXT = 'Export cancelled. No files were kept.';
export const FAILED_FIX = 'Try again, or pick a coarser level.';

/** The done line: files saved where the person picked, or the one download the browser now has. */
export const DONE_TEXT: Record<ExportDelivery, (files: string[], target: string) => string> = {
    picked: (files, target) =>
        `Saved ${files.length} ${files.length === 1 ? 'file' : 'files'} to ${target}`,
    download: ([name]) => `Your browser is downloading ${name}`,
};
