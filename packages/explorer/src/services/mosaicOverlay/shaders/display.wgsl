// The display row, one uniform buffer bound in every pass (byte layout: overlayShaders.constants).
struct Display {
    curve: u32,
    combine: u32,
    colormap: u32,
    black: f32,
    white: f32,
    softness: f32,
    gain: f32,
    opacity: f32,
    soften: u32,
    noiseSigmas: f32,
    fade: u32,
    fadeK: f32,
    lumAmount: f32,
    curveY: vec4f,
    curveM: vec4f,
    curveY4: f32,
    curveM4: f32,
    contrast: f32,
    saturation: f32,
    vibrance: f32,
};

const CURVE_LINEAR = 1u;
const CURVE_LOG = 2u;
const COMBINE_LUPTON = 0u;
const COMBINE_SCREEN = 2u;
const COLORMAP_AFMHOT = 1u;
const COLORMAP_GREY = 2u;
const SOFTEN_NOISE = 1u;
const FADE_ON = 1u;

// 0 at black, 1 at white, clamped. Below black is 0 whatever the curve (log of a negative is NaN). `soft` is the
// pixel's softness: display.softness, or noiseSigmas of its local noise, averaged over a group (composite).
fn stretch(x: f32, d: Display, soft: f32) -> f32 {
    let t = max(x - d.black, 0.0);
    let span = d.white - d.black;
    var s = asinh(t / soft) / asinh(span / soft);
    if (d.curve == CURVE_LINEAR) {
        s = t / span;
    } else if (d.curve == CURVE_LOG) {
        s = log(1.0 + t / soft) / log(1.0 + span / soft);
    }
    return clamp(s, 0.0, 1.0);
}
