// The output's colour at one screen pixel, before the clip tint and the opacity: chroma smoothing, local contrast
// against the blurred base view, finish (tone, saturation), white cores, sRGB. One function for the output fragment
// and the histogram's count pass, so the counts are the bytes the screen shows (spec C1, ruling 6). It takes what it
// reads as parameters (bindings: gpu/passes/outputGroupLayout.ts); each blurred target is sampled at its own
// BlurFrame row through the one filtering sampler (formats: blur/io.wesl, mix/io.wesl).
import package::lib::blur::BlurFrame;
import package::lib::constants::LUMA;
import package::lib::display::Display;
import package::lib::pixel::{confidence, localContrast, LUMA_MIN};
import package::output::finish::finish;

// A saturated core whitens only as its finished display-linear luma climbs from LOW to HIGH (display white 1): a core
// the preset clipped to a colour well under white (the Galactic Centre's orange, luma ~0.4) keeps it.
const CORE_WHITE_LUMA_LOW: f32 = 0.8;
const CORE_WHITE_LUMA_HIGH: f32 = 0.95;

// The canvas format is 8-bit unorm (not -srgb), so the transfer curve is applied here.
fn srgbEncode(colour: vec3f) -> vec3f {
    return select(1.055 * pow(colour, vec3f(1.0 / 2.4)) - 0.055, 12.92 * colour, colour <= vec3f(0.0031308));
}

// `pixel` is the pixel's centre in screen px; `texel` the display target there, which the caller loaded and found
// covered (alpha > 0). textureSampleLevel, not textureSample: the count pass is a compute stage.
fn outputColour(
    pixel: vec2f,
    texel: vec4f,
    display: Display,
    contrast: BlurFrame,
    baseLuma: texture_2d<f32>,
    blurSampler: sampler,
    chroma: BlurFrame,
    chromaBlur: texture_2d<f32>,
    fill: BlurFrame,
    fillBlur: texture_2d<f32>,
    luminance: texture_2d<f32>,
) -> vec3f {
    // Chroma (spec C5, C17): the pixel keeps its own luma. Its own chroma is the colour noise blur's while that step
    // draws (σ > 0), else its own; where coverage is short of the whole mix it gives way to the fill, the confident
    // pixels' chroma around it (neutral where none is in reach). Luma is exact, so local contrast below sees the
    // brightness it would have.
    let luma = dot(texel.rgb, LUMA);
    var own = select(vec3f(1.0), texel.rgb / luma, luma > LUMA_MIN);
    if (chroma.sigmaPx > 0.0) {
        let blurred = textureSampleLevel(chromaBlur, blurSampler, pixel * chroma.uvScale + chroma.uvOffset, 0.0);
        own = select(own, blurred.rgb / blurred.a, blurred.a > LUMA_MIN);
    }
    let fillTexel = textureSampleLevel(fillBlur, blurSampler, pixel * fill.uvScale + fill.uvOffset, 0.0);
    let filled = select(vec3f(1.0), fillTexel.rgb / fillTexel.a, fillTexel.a > LUMA_MIN);
    var colour = luma * mix(filled, own, confidence(texel.a));
    let base = textureSampleLevel(baseLuma, blurSampler, pixel * contrast.uvScale + contrast.uvOffset, 0.0).rg;
    // No base coverage within reach (its chunks still on the way): the pixel stands alone. The step fades out as σ
    // drops below one base pixel, which contrastFrame makes LOCAL_CONTRAST_MIN_PX screen pixels there (owner ruling 5).
    if (base.g > 0.0) {
        colour = localContrast(colour, base.r / base.g, display, clamp(contrast.sigmaPx, 0.0, 1.0));
    }
    // Saturated cores draw display white (STIFF's rule: white if any filter clipped), after the finish, so a tone curve
    // that tops out under 1 cannot grey them; only where the finished pixel already nears white, because a white disc
    // on a plateau the preset clipped to a colour reads as a sticker. The chroma taps left the cores out, so their halos
    // keep the stars' own colour (spec C14).
    let finished = finish(colour, display);
    let sat = min(textureLoad(luminance, vec2i(pixel), 0).a, 1.0);
    let whiteWeight = sat * smoothstep(CORE_WHITE_LUMA_LOW, CORE_WHITE_LUMA_HIGH, dot(finished, LUMA));
    return srgbEncode(mix(finished, vec3f(1.0), whiteWeight));
}
