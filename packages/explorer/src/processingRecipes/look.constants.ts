import type { LookStep } from '@roman-explorer/shared/@types/processingRecipe/steps/quick/LookStep';
import type { StretchStep } from '@roman-explorer/shared/@types/processingRecipe/steps/input/StretchStep';
import type { LookMacro } from '../@types/processingRecipe/LookMacro';
import { ratioSpan } from '../utils/processingRecipe/editor/ratioSpan';

/** The stretch field the star-softness trim moves, per softening mode: the asinh knee either way. */
const STAR_KNEE_FIELD: Record<StretchStep['soften'], 'softness' | 'noiseSigmas'> = {
    fixed: 'softness',
    noise: 'noiseSigmas',
};

// The trims' reach at ±1, tuned by eye on Carina and Orion (spec C11): each end a different mood. Stops are
// powers of two of the field they scale.
const BRIGHTNESS_STOPS = 2;
const CONTRAST_STOPS = 1;
const COLOUR_STOPS = 1;
/** Each filter's black moves by this many of its own level-0 σ, positive darker: in σ, not a share of the span, so
 * every filter's noise crosses black together and no one channel speckles. */
const BACKGROUND_SIGMAS = 4;
const STAR_KNEE_STOPS = 1.5;
const NEBULA_DETAIL_STOPS = 1;
const NEBULA_COMPRESS = 0.5;

/** The look trims, in slider order. A lower knee (stars > 0) also lifts faint nebulosity; the knee is shared. */
export const LOOK_MACROS: Record<Exclude<keyof LookStep, 'kind'>, LookMacro> = {
    brightness: {
        label: 'Brightness',
        hint: `Exposure ±${BRIGHTNESS_STOPS} stops`,
        apply: (v, { stretch, ...d }) => ({
            ...d,
            stretch: { ...stretch, exposure: stretch.exposure + BRIGHTNESS_STOPS * v },
        }),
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
        hint: `Black point ±${BACKGROUND_SIGMAS} σ of each filter's sky noise`,
        // Balance's anchors move with their layers, or the sky lands off neutral; a filter without σ stays.
        apply: (v, d) => {
            const lift = (sigma: number) =>
                Number.isFinite(sigma) ? v * BACKGROUND_SIGMAS * sigma : 0;
            return {
                ...d,
                layers: d.layers.map((l) => ({ ...l, sky: l.sky + lift(l.sigmas[0]) })),
                balance: d.balance?.map((a) => ({ ...a, low: a.low + lift(a.sigma) })) ?? null,
            };
        },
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
