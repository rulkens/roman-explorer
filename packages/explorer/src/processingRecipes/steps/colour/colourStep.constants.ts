import type { ColourMode } from '@roman-explorer/shared/@types/processingRecipe/ColourMode';
import type { ColourStep } from '@roman-explorer/shared/@types/processingRecipe/steps/colour/ColourStep';
import type { Step } from '@roman-explorer/shared/@types/processingRecipe/Step';
import type { StepKind } from '@roman-explorer/shared/@types/processingRecipe/StepKind';
import type { StepDef } from '../../../@types/processingRecipe/StepDef';

/** Each mode's step with its own fields at their defaults: a mode switch and the parser start from it. */
export const COLOUR_MODES: { [M in ColourMode['mode']]: Extract<ColourStep, { mode: M }> } = {
    hues: { kind: 'colour', mode: 'hues' },
    colormap: { kind: 'colour', mode: 'colormap', map: 'afmhot' },
};

/** Why a colour map hides Combine, Luminance, Colour noise and Balance: COLOUR_MAP_DRAWS. */
export const COLOUR_MAP_HINT =
    'Draws with Combine set to Add, Luminance, Colour noise and Balance off';

export const COLOUR_STEP: StepDef<'colour'> = {
    type: 'colour',
    required: true,
    label: 'Colour',
    defaults: COLOUR_MODES.hues,
    fields: [
        {
            type: 'choice',
            key: 'mode',
            label: 'Mode',
            options: [
                { value: 'hues', label: 'Filter hues' },
                { value: 'colormap', label: 'Colour map', hint: COLOUR_MAP_HINT },
            ],
        },
        {
            type: 'choice',
            key: 'map',
            label: 'Map',
            options: [
                { value: 'afmhot', label: 'afmhot' },
                { value: 'grey', label: 'grey' },
            ],
        },
    ],
};

/**
 * What a colour map draws in place of the steps it makes inert: one brightness channel has nothing to
 * combine but a sum, and no chromaticity for a luminance layer or a balance to keep. The editor hides them.
 */
export const COLOUR_MAP_DRAWS: Partial<Record<StepKind, Partial<Step>>> = {
    combine: { mode: 'add' },
    luminance: { enabled: false },
    chroma: { enabled: false },
    balance: { enabled: false },
};
