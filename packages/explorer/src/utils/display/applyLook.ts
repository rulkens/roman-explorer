import type { LookStep } from '@roman-explorer/shared/@types/processingRecipe/steps/finish/LookStep';
import type { MosaicDisplay } from '../../@types/mosaic/display/MosaicDisplay';
import { LOOK_MACROS } from '../../processingRecipes/look.constants';

/** Folds every look macro over the display row; a trim of 0 is each macro's identity. */
export function applyLook(display: MosaicDisplay, look: Omit<LookStep, 'kind'>): MosaicDisplay {
    return Object.entries(LOOK_MACROS).reduce((row, [key, macro]) => {
        const value = look[key as keyof typeof LOOK_MACROS];
        return macro.apply(value, row);
    }, display);
}
