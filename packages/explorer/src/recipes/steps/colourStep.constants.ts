import type { StepDef } from '../../@types/recipe/StepDef';

export const COLOUR_STEP: StepDef<'colour'> = {
    kind: 'colour',
    order: 4,
    required: true,
    label: 'Colour',
    defaults: { kind: 'colour', mode: 'spread' },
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
