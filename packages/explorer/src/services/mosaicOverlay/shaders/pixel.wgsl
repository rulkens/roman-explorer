// The per-pixel math on values, not textures: the passes call it on their texels, and an anchor pass can call it on
// uniform inputs, so both run one implementation. The display row is one uniform buffer every pass but the blur
// binds (byte layout: overlayShaders.constants). Names it needs (isFiniteValue, SCREEN_MAX, LUMA, LUMA_MIN,
// LOCAL_CONTRAST_FLOOR, COVERAGE_LOW, COVERAGE_FULL) come before it.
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
    toneContrast: f32,
    saturation: f32,
    vibrance: f32,
    balanceOn: f32,
    contrastCompress: f32,
    contrastKnee: f32,
    contrastDetail: f32,
    chromaFade: f32,
};

// A blur's row (the blur passes and the output): a screen pixel p reads the blurred target at uv p · uvScale +
// uvOffset; σ in target pixels.
struct BlurFrame {
    uvScale: vec2f,
    uvOffset: vec2f,
    sigmaPx: f32,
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

fn hasSigma(sigma: f32) -> bool {
    return isFiniteValue(sigma) && sigma > 0.0;
}

// The sample above the filter's sky in units of its spread, times its gain: n. `v` comes with the draw's
// background already subtracted.
fn normalisedSample(v: f32, sky: f32, spread: f32, gain: f32) -> f32 {
    return (v - sky) / spread * gain;
}

// The inverse of normalisedSample: the raw sample whose normalised value is `n`, `sky` taking whatever offset the
// caller keeps the raw value in (accumulate adds the draw's background).
fn rawAt(n: f32, sky: f32, spread: f32, gain: f32) -> f32 {
    return sky + n * spread / gain;
}

// Gain is an exposure on the filter: the knee stays at the filter's own noise, so gain acts as with fixed softness.
fn sampleSoftness(stretchSigma: f32, d: Display) -> f32 {
    let noiseSoft = d.noiseSigmas * stretchSigma;
    return select(d.softness, noiseSoft, d.soften == SOFTEN_NOISE && hasSigma(stretchSigma));
}

// What one finite sample adds to its group target: n, a count of 1, its softness. Accumulate writes it and the anchor
// pass builds the same, so a group's sum is made one way.
fn memberSample(n: f32, stretchSigma: f32, d: Display) -> vec3f {
    return vec3f(n, 1.0, sampleSoftness(stretchSigma, d));
}

// One group's share of the composite pair: `sum` its weighted rgb with alpha mean(W), `softness` its softness times
// mean(W), so the resolve's ÷ alpha gives weight-means.
struct GroupSum {
    sum: vec4f,
    softness: f32,
};

// `members` is the group target's texel (Σn, count, Σsoftness), divided here into the member means. Add and screen
// stretch each group here; Lupton the summed intensity in the resolve.
fn groupContribution(members: vec3f, weight: vec3f, d: Display) -> GroupSum {
    let n = members.x / members.y;
    let soft = members.z / members.y;
    let v = select(stretch(n, d, soft), n, d.combine == COMBINE_LUPTON);
    var rgb = weight * v;
    if (d.combine == COMBINE_SCREEN) {
        // Screen 1 − Π(1 − x) as a sum of −ln(1 − x): the blend stays one/one, and the resolve divides by the
        // coverage before 1 − exp(−Σ), so a group with no data never darkens the rest.
        rgb = -log(1.0 - min(rgb, vec3f(SCREEN_MAX)));
    }
    let w = (weight.x + weight.y + weight.z) / 3.0;
    return GroupSum(vec4f(rgb, w), soft * w);
}

// Whether a luminance sample landed on the texel (g 0 is none); amount 0 (step absent) is the identity.
fn lumLanded(lum: vec4f, d: Display) -> bool {
    return d.lumAmount > 0.0 && lum.g > 0.0;
}

// A texel's display-linear colour where colour landed (sum.a > 0): weighted mean, Screen, Lupton or colormap, then
// luminance. `softSum` and `lum` are the softness and luminance targets' texels. No gain, no
// balance: the caller applies them.
fn resolveColour(sum: vec4f, softSum: f32, lum: vec4f, d: Display) -> vec3f {
    var c = sum.rgb / sum.a;
    if (d.combine == COMBINE_SCREEN) {
        c = 1.0 - exp(-c);
    }
    let mean = (c.r + c.g + c.b) / 3.0;
    if (d.combine == COMBINE_LUPTON) {
        // Lupton: stretch the shared intensity and scale every channel by the same factor. The channels scale
        // from black, not 0 (Lupton 2004 subtracts the sky), so the hue kept is that of the colour above black:
        // a black off 0 shifts the raw channel ratios, and a black below the sky lifts a pixel whose mean is
        // negative. The softness is the groups' weight-mean (d.softness everywhere in fixed mode).
        let soft = softSum / sum.a;
        let above = mean - d.black;
        c = select(vec3f(0.0), (c - d.black) * stretch(mean, d, soft) / above, above > 0.0);
    } else if (d.colormap == COLORMAP_AFMHOT) {
        c = clamp(vec3f(2.0 * mean, 2.0 * mean - 0.5, 2.0 * mean - 1.0), vec3f(0.0), vec3f(1.0));
    } else if (d.colormap == COLORMAP_GREY) {
        c = vec3f(mean);
    }
    // LRGB: the luminance filters' weighted, stretched mean sets the pixel's luma, its chromaticity kept (as Lupton
    // keeps hue). A luminance filter weighs in from its own colour group, so luminance lands only where colour did.
    if (lumLanded(lum, d)) {
        let y = dot(c, LUMA);
        let yt = mix(y, stretch(lum.r / lum.g, d, lum.b / lum.g), d.lumAmount);
        c = select(vec3f(yt), c * yt / y, y > LUMA_MIN);
    }
    return c;
}

// How far a pixel's colour can be trusted from its coverage, the share of the mix's colour weight with data (spec
// C17): 0 up to COVERAGE_LOW, 1 from COVERAGE_FULL. Every chroma blur tap is weighted by it.
fn confidence(coverage: f32) -> f32 {
    return smoothstep(COVERAGE_LOW, COVERAGE_FULL, coverage);
}

fn logLuma(c: vec3f) -> f32 {
    return log2(max(dot(c, LUMA), LOCAL_CONTRAST_FLOOR));
}

// Local contrast in log2 luma (spec "Local contrast"): `b` is this pixel's base, the blurred log luma. Above the knee
// the base is compressed; the detail ℓ − b is scaled; the colour scales as a whole, keeping chromaticity. `amount`
// fades the step toward the identity (0). Compress 0 and detail 1 give back c.
fn localContrast(c: vec3f, b: f32, d: Display, amount: f32) -> vec3f {
    let l = logLuma(c);
    let knee = log2(d.contrastKnee);
    let compress = d.contrastCompress * amount;
    let detail = 1.0 + (d.contrastDetail - 1.0) * amount;
    let base = select(b, knee + (1.0 - compress) * (b - knee), b > knee);
    return c * exp2(base + detail * (l - b) - l);
}
