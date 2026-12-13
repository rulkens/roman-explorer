// The display row, one uniform buffer bound in both passes (byte layout: overlayShaders.constants).
struct Display {
    curve: u32,
    combine: u32,
    colormap: u32,
    black: f32,
    white: f32,
    softness: f32,
    gain: f32,
    opacity: f32,
};

const CURVE_LINEAR = 1u;
const CURVE_LOG = 2u;
const COMBINE_ADD = 1u;
const COLORMAP_AFMHOT = 1u;
const COLORMAP_GREY = 2u;

// 0 at black, 1 at white, clamped. Below black is 0 whatever the curve (log of a negative is NaN).
fn stretch(x: f32, d: Display) -> f32 {
    let t = max(x - d.black, 0.0);
    let span = d.white - d.black;
    var s = asinh(t / d.softness) / asinh(span / d.softness);
    if (d.curve == CURVE_LINEAR) {
        s = t / span;
    } else if (d.curve == CURVE_LOG) {
        s = log(1.0 + t / d.softness) / log(1.0 + span / d.softness);
    }
    return clamp(s, 0.0, 1.0);
}
