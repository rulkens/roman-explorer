import type { ColourMode } from '@roman-explorer/shared/@types/recipe/ColourMode';
import type { ColourStep } from '@roman-explorer/shared/@types/recipe/steps/ColourStep';
import type { StepDef } from '../../@types/recipe/StepDef';

/** Each mode's step with its own fields at their defaults: a mode switch and the parser start from it. */
export const COLOUR_MODES: { [M in ColourMode['mode']]: Extract<ColourStep, { mode: M }> } = {
    spread: { kind: 'colour', mode: 'spread' },
    fixed: { kind: 'colour', mode: 'fixed', colours: {} },
    colormap: { kind: 'colour', mode: 'colormap', map: 'afmhot' },
};

export const COLOUR_STEP: StepDef<'colour'> = {
    kind: 'colour',
    order: 5,
    required: true,
    label: 'Colour',
    defaults: COLOUR_MODES.spread,
    fields: [
        {
            type: 'choice',
            key: 'mode',
            label: 'Mode',
            options: [
                { value: 'spread', label: 'Spread hues' },
                { value: 'fixed', label: 'Fixed hues' },
                { value: 'colormap', label: 'Colour map' },
            ],
        },
        { type: 'filterColours', key: 'colours', label: 'Colours' },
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
    summary: (s) => (s.mode === 'colormap' ? `map ${s.map}` : s.mode),
};
