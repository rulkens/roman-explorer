// The per-pixel math on values, not textures: the passes call it on their texels, and the anchor pass on uniform
// inputs, so both run one implementation.
import package::lib::constants::{
    COLORMAP_AFMHOT, COLORMAP_GREY, COMBINE_LUPTON, COMBINE_SCREEN, COVERAGE_FULL, COVERAGE_LOW, CURVE_LINEAR, CURVE_LOG,
    LUMA, SOFTEN_NOISE,
};
import package::lib::display::Display;
import package::lib::sampling::isFiniteValue;

// Screen's cap on W · s before −ln(1 − x): 1 would be +Infinity, which the half-float pair cannot sum.
const SCREEN_MAX = 0.999;
// Below this luma a pixel has no chromaticity to keep, so the luminance step draws it grey.
const LUMA_MIN = 0.00001;
// Display luma floor before log2: below 8-bit sRGB's first step (3e-4 linear), so every shown level keeps its log.
const LOCAL_CONTRAST_FLOOR: f32 = 0.0001;

// 0 at black, 1 at white, clamped. Below black is 0 whatever the curve (log of a negative is NaN). `soft` is the
// pixel's softness: display.softness, or noiseSigmas of its local noise, averaged over a group (composite).
fn stretch(value: f32, display: Display, soft: f32) -> f32 {
    let above = max(value - display.black, 0.0);
    let span = display.white - display.black;
    var stretched = asinh(above / soft) / asinh(span / soft);
    if (display.curve == CURVE_LINEAR) {
        stretched = above / span;
    } else if (display.curve == CURVE_LOG) {
        stretched = log(1.0 + above / soft) / log(1.0 + span / soft);
    }
    return clamp(stretched, 0.0, 1.0);
}

fn hasSigma(sigma: f32) -> bool {
    return isFiniteValue(sigma) && sigma > 0.0;
}

// The sample above the filter's sky in units of its spread, times its gain: n. `value` comes with the draw's
// background already subtracted.
fn normalisedSample(value: f32, sky: f32, spread: f32, gain: f32) -> f32 {
    return (value - sky) / spread * gain;
}

// The inverse of normalisedSample: the raw sample whose normalised value is `normalised`, `sky` taking whatever offset
// the caller keeps the raw value in (accumulate adds the draw's background).
fn rawAt(normalised: f32, sky: f32, spread: f32, gain: f32) -> f32 {
    return sky + normalised * spread / gain;
}

// Gain is an exposure on the filter: the knee stays at the filter's own noise, so gain acts as with fixed softness.
fn sampleSoftness(stretchSigma: f32, display: Display) -> f32 {
    let noiseSoft = display.noiseSigmas * stretchSigma;
    return select(display.softness, noiseSoft, display.soften == SOFTEN_NOISE && hasSigma(stretchSigma));
}

// What one finite sample adds to its group target: n, a count of 1, its softness. Accumulate writes it and the anchor
// pass builds the same, so a group's sum is made one way.
fn memberSample(normalised: f32, stretchSigma: f32, display: Display) -> vec3f {
    return vec3f(normalised, 1.0, sampleSoftness(stretchSigma, display));
}

// One group's share of the composite pair: `sum` its weighted rgb with alpha mean(W), `softness` its softness times
// mean(W), so the resolve's ÷ alpha gives weight-means.
struct GroupSum {
    sum: vec4f,
    softness: f32,
};

// `members` is the group target's texel (Σn, count, Σsoftness), divided here into the member means. Add and screen
// stretch each group here; Lupton the summed intensity in the resolve.
fn groupContribution(members: vec3f, weight: vec3f, display: Display) -> GroupSum {
    let normalised = members.x / members.y;
    let soft = members.z / members.y;
    let value = select(stretch(normalised, display, soft), normalised, display.combine == COMBINE_LUPTON);
    var rgb = weight * value;
    if (display.combine == COMBINE_SCREEN) {
        // Screen 1 − Π(1 − x) as a sum of −ln(1 − x): the blend stays one/one, and the resolve divides by the
        // coverage before 1 − exp(−Σ), so a group with no data never darkens the rest.
        rgb = -log(1.0 - min(rgb, vec3f(SCREEN_MAX)));
    }
    let meanWeight = (weight.x + weight.y + weight.z) / 3.0;
    return GroupSum(vec4f(rgb, meanWeight), soft * meanWeight);
}

// Whether a luminance sample landed on the texel (g 0 is none); amount 0 (step absent) is the identity.
fn lumLanded(lum: vec4f, display: Display) -> bool {
    return display.lumAmount > 0.0 && lum.g > 0.0;
}

// A texel's display-linear colour where colour landed (sum.a > 0): weighted mean, Screen, Lupton or colormap, then
// luminance. `softSum` and `lum` are the softness and luminance targets' texels. No gain, no
// balance: the caller applies them.
fn resolveColour(sum: vec4f, softSum: f32, lum: vec4f, display: Display) -> vec3f {
    var colour = sum.rgb / sum.a;
    if (display.combine == COMBINE_SCREEN) {
        colour = 1.0 - exp(-colour);
    }
    let mean = (colour.r + colour.g + colour.b) / 3.0;
    if (display.combine == COMBINE_LUPTON) {
        // Lupton: stretch the shared intensity and scale every channel by the same factor. The channels scale
        // from black, not 0 (Lupton 2004 subtracts the sky), so the hue kept is that of the colour above black:
        // a black off 0 shifts the raw channel ratios, and a black below the sky lifts a pixel whose mean is
        // negative. The softness is the groups' weight-mean (display.softness everywhere in fixed mode).
        let soft = softSum / sum.a;
        let above = mean - display.black;
        colour = select(vec3f(0.0), (colour - display.black) * stretch(mean, display, soft) / above, above > 0.0);
    } else if (display.colormap == COLORMAP_AFMHOT) {
        colour = clamp(vec3f(2.0 * mean, 2.0 * mean - 0.5, 2.0 * mean - 1.0), vec3f(0.0), vec3f(1.0));
    } else if (display.colormap == COLORMAP_GREY) {
        colour = vec3f(mean);
    }
    // LRGB: the luminance filters' weighted, stretched mean sets the pixel's luma, its chromaticity kept (as Lupton
    // keeps hue). A luminance filter weighs in from its own colour group, so luminance lands only where colour did.
    if (lumLanded(lum, display)) {
        let luma = dot(colour, LUMA);
        let targetLuma = mix(luma, stretch(lum.r / lum.g, display, lum.b / lum.g), display.lumAmount);
        colour = select(vec3f(targetLuma), colour * targetLuma / luma, luma > LUMA_MIN);
    }
    return colour;
}

// How far a pixel's colour can be trusted from its coverage, the share of the mix's colour weight with data (spec
// C17): 0 up to COVERAGE_LOW, 1 from COVERAGE_FULL. Every chroma blur tap is weighted by it.
fn confidence(coverage: f32) -> f32 {
    return smoothstep(COVERAGE_LOW, COVERAGE_FULL, coverage);
}

fn logLuma(colour: vec3f) -> f32 {
    return log2(max(dot(colour, LUMA), LOCAL_CONTRAST_FLOOR));
}

// Local contrast in log2 luma (spec "Local contrast"): `baseLog` is this pixel's base, the blurred log luma. Above the
// knee the base is compressed; the detail pixelLog − baseLog is scaled; the colour scales as a whole, keeping
// chromaticity. `amount` fades the step toward the identity (0). Compress 0 and detail 1 give back colour.
fn localContrast(colour: vec3f, baseLog: f32, display: Display, amount: f32) -> vec3f {
    let pixelLog = logLuma(colour);
    let knee = log2(display.contrastKnee);
    let compress = display.contrastCompress * amount;
    let detail = 1.0 + (display.contrastDetail - 1.0) * amount;
    let base = select(baseLog, knee + (1.0 - compress) * (baseLog - knee), baseLog > knee);
    return colour * exp2(base + detail * (pixelLog - baseLog) - pixelLog);
}
