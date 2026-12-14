// The frame's last pass, over the resolve's display target: chroma smoothing, local contrast against the blurred base
// view, finish
// (tone, saturation), sRGB, premultiplied by the opacity onto the canvas.
@group(0) @binding(0) var<uniform> display: Display;
@group(0) @binding(1) var displayLinear: texture_2d<f32>;
@group(0) @binding(2) var<uniform> contrast: BlurFrame;
@group(0) @binding(3) var baseLuma: texture_2d<f32>;
@group(0) @binding(4) var baseSampler: sampler;
@group(0) @binding(5) var<uniform> chroma: BlurFrame;
@group(0) @binding(6) var chromaBlur: texture_2d<f32>;

// The canvas format is 8-bit unorm (not -srgb), so the transfer curve is applied here.
fn srgbEncode(c: vec3f) -> vec3f {
    return select(1.055 * pow(c, vec3f(1.0 / 2.4)) - 0.055, 12.92 * c, c <= vec3f(0.0031308));
}

@fragment fn fs_output(@builtin(position) pos: vec4f) -> @location(0) vec4f {
    let d = textureLoad(displayLinear, vec2i(pos.xy), 0);
    if (d.a <= 0.0) {
        return vec4f(0.0); // no data: Aladin shows through
    }
    var c = d.rgb;
    // Chroma smoothing (spec C5): the pixel keeps its own luma and takes its neighbourhood's chroma, while the colour
    // noise step draws (σ > 0). Luma is exact, so local contrast below sees the brightness it would have.
    if (chroma.sigmaPx > 0.0) {
        let b = textureSampleLevel(chromaBlur, baseSampler, pos.xy * chroma.uvScale + chroma.uvOffset, 0.0);
        if (b.a > LUMA_MIN) {
            c = dot(c, LUMA) * b.rgb / b.a;
        }
    }
    let b = textureSampleLevel(baseLuma, baseSampler, pos.xy * contrast.uvScale + contrast.uvOffset, 0.0).rg;
    // No base coverage within reach (its chunks still on the way): the pixel stands alone. The step fades out as σ
    // drops below one base pixel, which contrastFrame makes LOCAL_CONTRAST_MIN_PX screen pixels there (owner ruling 5).
    if (b.g > 0.0) {
        c = localContrast(c, b.r / b.g, display, clamp(contrast.sigmaPx, 0.0, 1.0));
    }
    let out = srgbEncode(finish(c, display));
    return vec4f(out * display.opacity, display.opacity);
}
