import type { DiskStatus } from '../../../@types/processingRecipe/DiskStatus';

export const PROCESSING_RECIPE_LABEL = 'Preset';
export const PRESETS_GROUP = 'Built-in';
export const SAVED_GROUP = 'Saved';
export const MODIFIED_TEXT = 'Modified';
export const RESET_LABEL = 'Reset';
export const SAVE_LABEL = 'Save';
export const DELETE_LABEL = 'Delete';
export const UNDO_LABEL = 'Undo';
export const DELETED_TEXT = 'Deleted ·';

/** What each disk state says; 'unknown' says nothing, so nothing shows before a first save. */
export const saveStatusText = (disk: DiskStatus, reason: string | null): string => {
    switch (disk) {
        case 'saving':
            return 'Saving…';
        case 'saved':
            return 'Saved';
        case 'unreachable':
            return 'Saved in this browser only, dev server unreachable';
        case 'failed':
            return `Not saved: ${reason ?? 'unknown reason'}`;
        case 'unknown':
            return '';
    }
};
