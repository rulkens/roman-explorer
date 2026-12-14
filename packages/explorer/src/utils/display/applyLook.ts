import type { LookStep } from '@roman-explorer/shared/@types/processingRecipe/steps/finish/LookStep';
import type { MosaicDisplay } from '../../@types/mosaic/display/MosaicDisplay';
import { LOOK_MACROS } from '../../processingRecipes/look.constants';

/** Folds every look macro over the display row; all-zero trims return the same row, so memos hold. */
export function applyLook(display: MosaicDisplay, look: Omit<LookStep, 'kind'>): MosaicDisplay {
    return Object.entries(LOOK_MACROS).reduce((row, [key, macro]) => {
        const value = look[key as keyof typeof LOOK_MACROS];
        return value === 0 ? row : macro.apply(value, row);
    }, display);
}
