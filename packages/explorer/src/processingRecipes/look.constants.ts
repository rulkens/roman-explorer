import type { LookStep } from '@roman-explorer/shared/@types/processingRecipe/steps/finish/LookStep';
import type { StretchStep } from '@roman-explorer/shared/@types/processingRecipe/steps/input/StretchStep';
import type { LookMacro } from '../@types/processingRecipe/LookMacro';
import { ratioSpan } from '../utils/processingRecipe/editor/ratioSpan';

/** The stretch field the star-softness trim moves, per softening mode: the asinh knee either way. */
export const STAR_KNEE_FIELD: Record<StretchStep['soften'], 'softness' | 'noiseSigmas'> = {
    fixed: 'softness',
    noise: 'noiseSigmas',
};

// The trims' reach at ±1, tuned by eye on Carina and Orion (spec C11): each end a different mood. Stops are
// powers of two of the field they scale. Background is the touchiest: the sky sits a hair above black in
// normalised units, so 0.06 % of the span (0.012 at white 20) already takes Fornax A's sky to black.
const BRIGHTNESS_STOPS = 2;
const CONTRAST_STOPS = 1;
const COLOUR_STOPS = 1;
/** Black's move as a fraction of the stretch's span (white − black); positive is darker. */
const BACKGROUND_SPAN = 0.0006;
const STAR_KNEE_STOPS = 1.5;
const NEBULA_DETAIL_STOPS = 1;
const NEBULA_COMPRESS = 0.5;

/** The look trims, in slider order. A lower knee (stars > 0) also lifts faint nebulosity; the knee is shared. */
export const LOOK_MACROS: Record<Exclude<keyof LookStep, 'kind'>, LookMacro> = {
    brightness: {
        label: 'Brightness',
        hint: `Gain ±${BRIGHTNESS_STOPS} stops`,
        apply: (v, d) => ({ ...d, gain: d.gain * 2 ** (BRIGHTNESS_STOPS * v) }),
    },
    contrast: {
        label: 'Contrast',
        hint: `Tone contrast ${ratioSpan(CONTRAST_STOPS)}`,
        apply: (v, d) => ({
            ...d,
            tone: { ...d.tone, contrast: d.tone.contrast * 2 ** (CONTRAST_STOPS * v) },
        }),
    },
    colour: {
        label: 'Colour',
        hint: `Saturation ${ratioSpan(COLOUR_STOPS)}`,
        apply: (v, d) => ({
            ...d,
            saturation: {
                ...d.saturation,
                saturation: d.saturation.saturation * 2 ** (COLOUR_STOPS * v),
            },
        }),
    },
    background: {
        label: 'Background',
        hint: `Black point ±${BACKGROUND_SPAN * 100} % of the stretch range`,
        apply: (v, { stretch, ...d }) => ({
            ...d,
            stretch: {
                ...stretch,
                black: stretch.black + v * BACKGROUND_SPAN * (stretch.white - stretch.black),
            },
        }),
    },
    stars: {
        label: 'Star softness',
        hint: `Stretch knee ${ratioSpan(-STAR_KNEE_STOPS)}`,
        apply: (v, { stretch, ...d }) => {
            const field = STAR_KNEE_FIELD[stretch.soften];
            return {
                ...d,
                stretch: { ...stretch, [field]: stretch[field] * 2 ** (-STAR_KNEE_STOPS * v) },
            };
        },
    },
    nebula: {
        label: 'Nebula detail',
        hint: `Detail ${ratioSpan(NEBULA_DETAIL_STOPS)} · compression ±${NEBULA_COMPRESS}`,
        apply: (v, { localContrast, ...d }) => ({
            ...d,
            localContrast: {
                ...localContrast,
                detail: localContrast.detail * 2 ** (NEBULA_DETAIL_STOPS * v),
                compress: Math.min(1, Math.max(0, localContrast.compress + NEBULA_COMPRESS * v)),
            },
        }),
    },
};
