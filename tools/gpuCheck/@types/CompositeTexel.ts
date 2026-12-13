/** One frame at CHECK_TEXEL: `rgba` the composite's rgba16float target, `softness` its r16float one, `linear` the
 * resolve's display-linear rgb (rgba16float), `rgb` the output pass's (rgba32float, before the canvas's 8 bits). */
export type CompositeTexel = {
    rgba: number[];
    softness: number;
    linear: number[];
    rgb: number[];
};
