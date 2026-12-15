import type { Vec2 } from '@roman-explorer/shared/@types/math/Vec2';

export const CANCEL_LABEL = 'Cancel export';
export const PROGRESS_LABEL = 'Export progress';
export const SAVING_TEXT = 'Saving files';
export const CANCELLED_TEXT = 'Export cancelled. No files were kept.';
export const FAILED_FIX = 'Try again, or pick a coarser level.';

export const writingText = (band: Vec2 | null, percent: number): string =>
    band ? `Writing band ${band[0]} of ${band[1]} · ${percent}%` : `Writing · ${percent}%`;
export const savedText = (count: number, target: string): string =>
    `Saved ${count} ${count === 1 ? 'file' : 'files'} to ${target}`;
