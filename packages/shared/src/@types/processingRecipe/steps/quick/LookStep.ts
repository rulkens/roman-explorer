/**
 * Six trims on the tuned steps, each −1..1, 0 = as tuned; LOOK_MACROS says what each one moves.
 * Applied to the display row (applyLook), in the pixel path only: the steps keep their values.
 * Required, so a file without it parses to all zeros and keeps its look.
 */
export type LookStep = {
    kind: 'look';
    brightness: number;
    contrast: number;
    colour: number;
    background: number;
    stars: number;
    nebula: number;
};
