import type { ChromaStep } from '@roman-explorer/shared/@types/processingRecipe/steps/colour/ChromaStep';
import type { LocalContrastStep } from '@roman-explorer/shared/@types/processingRecipe/steps/finish/LocalContrastStep';

/**
 * One pass of the seam check, a processing recipe setup every boundary must survive.
 * `soften` is the stretch's softening; `fade` the fade step's k, null for no fade step.
 * `contrast` is the local contrast step's params, null for none; `balance` whether balance is on; `chroma` the colour
 * noise step's params, null for none; `gradient` whether the gradient step subtracts the background planes.
 */
export type SeamMode = {
    name: string;
    soften: 'fixed' | 'noise';
    fade: number | null;
    contrast: Omit<LocalContrastStep, 'kind'> | null;
    balance: boolean;
    chroma: Omit<ChromaStep, 'kind'> | null;
    gradient: boolean;
};
