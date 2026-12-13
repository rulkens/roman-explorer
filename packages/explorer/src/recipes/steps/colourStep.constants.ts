import type { ColourMode } from '@roman-explorer/shared/@types/recipe/ColourMode';
import type { ColourStep } from '@roman-explorer/shared/@types/recipe/steps/ColourStep';
import type { StepDef } from '../../@types/recipe/editor/StepDef';

/** Each mode's step with its own fields at their defaults: a mode switch and the parser start from it. */
export const COLOUR_MODES: { [M in ColourMode['mode']]: Extract<ColourStep, { mode: M }> } = {
    hues: { kind: 'colour', mode: 'hues' },
    colormap: { kind: 'colour', mode: 'colormap', map: 'afmhot' },
};

export const COLOUR_STEP: StepDef<'colour'> = {
    kind: 'colour',
    order: 5,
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
                { value: 'colormap', label: 'Colour map' },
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
    summary: (s) => (s.mode === 'colormap' ? `map ${s.map}` : 'filter hues'),
};
