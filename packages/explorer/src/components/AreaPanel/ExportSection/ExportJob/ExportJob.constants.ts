export const CANCEL_LABEL = 'Cancel export';
export const PROGRESS_LABEL = 'Export progress';
export const OPENING_TEXT = 'Opening files';
export const SAVING_TEXT = 'Saving files';
export const CANCELLED_TEXT = 'Export cancelled. No files were kept.';
export const FAILED_FIX = 'Try again, or pick a coarser level.';

export const writingText = (band: number, bands: number, percent: number): string =>
    `Writing band ${band} of ${bands} · ${percent}%`;
export const savedText = (count: number, target: string): string =>
    `Saved ${count} ${count === 1 ? 'file' : 'files'} to ${target}`;
