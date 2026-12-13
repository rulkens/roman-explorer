import type { PresetNameProblem } from '../../../../@types/processingRecipe/editor/PresetNameProblem';

export const SAVE_AS_LABEL = 'Save as…';
export const SAVE_AS_ICON_SIZE = 16;
export const SAVE_AS_TITLE = 'Save preset as';
export const NAME_LABEL = 'Preset name';
export const NAME_PLACEHOLDER = 'My preset';
export const NAME_KEYS_HINT = 'Enter saves · Esc cancels';
export const CANCEL_LABEL = 'Cancel';
export const CONFIRM_LABEL = 'Save';

/** What the name field says about a problem, with the fix; `name` is the trimmed name typed. */
export const nameProblemText = (problem: PresetNameProblem, name: string): string => {
    switch (problem) {
        case 'empty':
            return 'Type a name to save the preset under.';
        case 'taken':
            return `A preset is already called “${name}”. Pick another name.`;
    }
};
