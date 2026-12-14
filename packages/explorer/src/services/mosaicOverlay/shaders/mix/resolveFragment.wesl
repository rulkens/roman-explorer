// Fullscreen pass over the composite pair: weighted mean, Screen, Lupton or colormap, luminance, balance, chroma fade and
// gain, written display-linear into the display target with alpha the coverage, the share of the mix's colour weight
// with data (balanced weights sum to 1 over the groups; 0 = no data); the output pass finishes.
import package::lib::constants::LUMA;
import package::lib::display::Display;
import package::lib::pixel::resolveColour;
import package::mix::io::FullscreenOut;

@group(0) @binding(0) var<uniform> display: Display;
@group(0) @binding(1) var summed: texture_2d<f32>;
@group(0) @binding(2) var softnesses: texture_2d<f32>;
@group(0) @binding(3) var luminance: texture_2d<f32>;
@group(0) @binding(4) var anchors: texture_2d<f32>;
@group(0) @binding(5) var weakestSnr: texture_2d<f32>;

// A channel whose white and sky anchors differ by less (display-linear) stays as it is: the balance slope divides
// by that span, which is about 0 when a filter's anchors are degenerate (p50 ≈ low + spread).
const BALANCE_MIN_SPAN: f32 = 0.0001;

// Balance per channel (spec "Balance"), piecewise linear through (0, 0), (sky, skyLuma) and (white, whiteLuma): the
// sky anchor lands on neutral grey at its own luma, the white anchor on neutral at its, and black stays black, so a sky
// trimmed below black takes no cast. A channel whose anchors lie closer than BALANCE_MIN_SPAN has nothing to balance;
// one whose sky anchor is not above 0 runs (0, 0) to (white, whiteLuma), so black still stays black.
fn balanceColour(colour: vec3f, sky: vec3f, white: vec3f) -> vec3f {
    let skyLuma = dot(sky, LUMA);
    let whiteLuma = dot(white, LUMA);
    let span = white - sky;
    let live = abs(span) >= vec3f(BALANCE_MIN_SPAN);
    let skyAbove = sky > vec3f(0.0);
    let below = live & (colour < sky) & skyAbove;
    let fromZero = live & !skyAbove & (white > vec3f(0.0));
    let upper = skyLuma + (colour - sky) * (whiteLuma - skyLuma) / select(vec3f(1.0), span, live);
    let lower = colour * skyLuma / select(vec3f(1.0), sky, below);
    let noSky = colour * whiteLuma / select(vec3f(1.0), white, fromZero);
    return select(colour, select(select(upper, lower, below), noSky, fromZero), live);
}

@fragment fn fs(in: FullscreenOut) -> @location(0) vec4f {
    let texel = vec2i(in.pos.xy);
    let colourSum = textureLoad(summed, texel, 0);
    let lum = textureLoad(luminance, texel, 0);
    if (colourSum.a <= 0.0) {
        return vec4f(0.0); // no data: the output pass leaves Aladin showing through
    }
    var colour = resolveColour(colourSum, textureLoad(softnesses, texel, 0).r, lum, display);
    // Balance off: the anchor texels are whatever a past frame left, so they are not read into the colour.
    let sky = textureLoad(anchors, vec2i(0, 0), 0).rgb;
    let white = textureLoad(anchors, vec2i(1, 0), 0).rgb;
    colour = select(colour, balanceColour(colour, sky, white), display.balanceOn > 0.5);
    // Chroma fade: grey at the pixel's own luma where the weakest group's SNR is low. The select keeps smoothstep off
    // its undefined equal edges at chromaFade 0.
    let weakest = textureLoad(weakestSnr, texel, 0).r;
    let chromaKeep = select(1.0, smoothstep(0.0, display.chromaFade, weakest), display.chromaFade > 0.0);
    colour = mix(vec3f(dot(colour, LUMA)), colour, chromaKeep);
    // Gain is exposure, so it runs here, before the output pass's hue-preserving clip: a gain below 1 brings a
    // clipped core back.
    return vec4f(colour * display.gain, colourSum.a);
}
