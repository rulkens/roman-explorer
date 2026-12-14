// Byte-layout contract with outputBindGroup: the binding numbers below. The frame's last pass, over the resolve's
// display target: chroma smoothing, local contrast against the blurred base view, finish (tone, saturation), white
// cores, sRGB, premultiplied by the opacity onto the canvas. Each blurred target is sampled at its own BlurFrame row
// through the one filtering sampler (formats: blur/io.wesl, mix/io.wesl).
import package::lib::blur::BlurFrame;
import package::lib::constants::{CORE_WHITE_LUMA_HIGH, CORE_WHITE_LUMA_LOW, LUMA, LUMA_MIN};
import package::lib::display::Display;
import package::lib::pixel::{confidence, localContrast};
import package::output::finish::finish;
import package::output::io::FullscreenOut;

@group(0) @binding(0) var<uniform> display: Display;
// The main view's display target.
@group(0) @binding(1) var displayLinear: texture_2d<f32>;
// Local contrast's row and its down target, the base view's blurred log luma.
@group(0) @binding(2) var<uniform> contrast: BlurFrame;
@group(0) @binding(3) var baseLuma: texture_2d<f32>;
@group(0) @binding(4) var blurSampler: sampler;
@group(0) @binding(5) var<uniform> chroma: BlurFrame;
@group(0) @binding(6) var chromaBlur: texture_2d<f32>;
@group(0) @binding(7) var<uniform> fill: BlurFrame;
@group(0) @binding(8) var fillBlur: texture_2d<f32>;
// The main view's luminance target, read for its a: Σ sat.
@group(0) @binding(9) var luminance: texture_2d<f32>;

// The canvas format is 8-bit unorm (not -srgb), so the transfer curve is applied here.
fn srgbEncode(c: vec3f) -> vec3f {
    return select(1.055 * pow(c, vec3f(1.0 / 2.4)) - 0.055, 12.92 * c, c <= vec3f(0.0031308));
}

@fragment fn fs(in: FullscreenOut) -> @location(0) vec4f {
    let d = textureLoad(displayLinear, vec2i(in.pos.xy), 0);
    if (d.a <= 0.0) {
        return vec4f(0.0); // no data: Aladin shows through
    }
    // Chroma (spec C5, C17): the pixel keeps its own luma. Its own chroma is the colour noise blur's while that step
    // draws (σ > 0), else its own; where coverage is short of the whole mix it gives way to the fill, the confident
    // pixels' chroma around it (neutral where none is in reach). Luma is exact, so local contrast below sees the
    // brightness it would have.
    let y = dot(d.rgb, LUMA);
    var own = select(vec3f(1.0), d.rgb / y, y > LUMA_MIN);
    if (chroma.sigmaPx > 0.0) {
        let b = textureSampleLevel(chromaBlur, blurSampler, in.pos.xy * chroma.uvScale + chroma.uvOffset, 0.0);
        own = select(own, b.rgb / b.a, b.a > LUMA_MIN);
    }
    let f = textureSampleLevel(fillBlur, blurSampler, in.pos.xy * fill.uvScale + fill.uvOffset, 0.0);
    let filled = select(vec3f(1.0), f.rgb / f.a, f.a > LUMA_MIN);
    var c = y * mix(filled, own, confidence(d.a));
    let b = textureSampleLevel(baseLuma, blurSampler, in.pos.xy * contrast.uvScale + contrast.uvOffset, 0.0).rg;
    // No base coverage within reach (its chunks still on the way): the pixel stands alone. The step fades out as σ
    // drops below one base pixel, which contrastFrame makes LOCAL_CONTRAST_MIN_PX screen pixels there (owner ruling 5).
    if (b.g > 0.0) {
        c = localContrast(c, b.r / b.g, display, clamp(contrast.sigmaPx, 0.0, 1.0));
    }
    // Saturated cores draw display white (STIFF's rule: white if any filter clipped), after the finish, so a tone curve
    // that tops out under 1 cannot grey them; only where the finished pixel already nears white, because a white disc
    // on a plateau the preset clipped to a colour reads as a sticker. The chroma taps left the cores out, so their halos
    // keep the stars' own colour (spec C14).
    let finished = finish(c, display);
    let sat = min(textureLoad(luminance, vec2i(in.pos.xy), 0).a, 1.0);
    let w = sat * smoothstep(CORE_WHITE_LUMA_LOW, CORE_WHITE_LUMA_HIGH, dot(finished, LUMA));
    let out = srgbEncode(mix(finished, vec3f(1.0), w));
    return vec4f(out * display.opacity, display.opacity);
}
