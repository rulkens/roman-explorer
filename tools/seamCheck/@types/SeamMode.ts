import type { LocalContrastStep } from '@roman-explorer/shared/@types/recipe/steps/LocalContrastStep';

/** One pass of the check: the stretch's softening, the fade's k and the local contrast step (null = no such step),
 * and whether the balance step is on. */
export type SeamMode = {
    name: string;
    soften: 'fixed' | 'noise';
    fade: number | null;
    contrast: Omit<LocalContrastStep, 'kind'> | null;
    balance: boolean;
};
