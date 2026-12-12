import type { DiskStatus } from '../../../@types/recipe/DiskStatus';

export const RECIPE_LABEL = 'Recipe';
export const PRESETS_GROUP = 'Presets';
export const SAVED_GROUP = 'Saved';
export const MODIFIED_TEXT = 'Modified';
export const RESET_LABEL = 'Reset';
export const SAVE_LABEL = 'Save';
export const SAVE_AS_LABEL = 'Save as…';
export const DELETE_LABEL = 'Delete';
export const UNDO_LABEL = 'Undo';
export const DELETED_TEXT = 'Deleted ·';
export const NAME_LABEL = 'Recipe name';
export const NAME_PLACEHOLDER = 'Name, then Enter';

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
