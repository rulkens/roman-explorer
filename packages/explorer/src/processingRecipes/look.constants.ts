import type { LookStep } from '@roman-explorer/shared/@types/processingRecipe/steps/finish/LookStep';
import type { StretchStep } from '@roman-explorer/shared/@types/processingRecipe/steps/input/StretchStep';
import type { LookMacro } from '../@types/processingRecipe/LookMacro';

/** The stretch field the star-softness trim moves, per softening mode: the asinh knee either way. */
export const STAR_KNEE_FIELD: Record<StretchStep['soften'], 'softness' | 'noiseSigmas'> = {
    fixed: 'softness',
    noise: 'noiseSigmas',
};

/**
 * The look trims, in slider order. The shapes are first guesses for the by-eye pass to tune (spec C11): each end
 * should give a clearly different mood. A lower knee (stars > 0) also lifts faint nebulosity; the knee is shared.
 */
export const LOOK_MACROS: Record<Exclude<keyof LookStep, 'kind'>, LookMacro> = {
    brightness: {
        label: 'Brightness',
        // ±1.5 stops.
        apply: (v, d) => ({ ...d, gain: d.gain * 2 ** (1.5 * v) }),
    },
    contrast: {
        label: 'Contrast',
        apply: (v, d) => ({
            ...d,
            tone: { ...d.tone, contrast: d.tone.contrast * 2 ** (0.6 * v) },
        }),
    },
    colour: {
        label: 'Colour',
        apply: (v, d) => ({
            ...d,
            saturation: { ...d.saturation, saturation: d.saturation.saturation * 2 ** v },
        }),
    },
    background: {
        label: 'Background',
        // Positive is darker: black rises by up to 1 % of the stretch's span.
        apply: (v, { stretch, ...d }) => ({
            ...d,
            stretch: {
                ...stretch,
                black: stretch.black + v * 0.01 * (stretch.white - stretch.black),
            },
        }),
    },
    stars: {
        label: 'Star softness',
        apply: (v, { stretch, ...d }) => {
            const field = STAR_KNEE_FIELD[stretch.soften];
            return { ...d, stretch: { ...stretch, [field]: stretch[field] * 2 ** -v } };
        },
    },
    nebula: {
        label: 'Nebula detail',
        apply: (v, { localContrast, ...d }) => ({
            ...d,
            localContrast: {
                ...localContrast,
                detail: localContrast.detail * 2 ** (0.6 * v),
                compress: Math.min(1, Math.max(0, localContrast.compress + 0.3 * v)),
            },
        }),
    },
};
