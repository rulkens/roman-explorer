// The frame's last pass, over the resolve's display target: finish (tone, saturation), sRGB, premultiplied by the
// opacity onto the canvas.
@group(0) @binding(0) var<uniform> display: Display;
@group(0) @binding(1) var displayLinear: texture_2d<f32>;

// The canvas format is 8-bit unorm (not -srgb), so the transfer curve is applied here.
fn srgbEncode(c: vec3f) -> vec3f {
    return select(1.055 * pow(c, vec3f(1.0 / 2.4)) - 0.055, 12.92 * c, c <= vec3f(0.0031308));
}

@fragment fn fs_output(@builtin(position) pos: vec4f) -> @location(0) vec4f {
    let d = textureLoad(displayLinear, vec2i(pos.xy), 0);
    if (d.a <= 0.0) {
        return vec4f(0.0); // no data: Aladin shows through
    }
    let c = srgbEncode(finish(d.rgb, display));
    return vec4f(c * display.opacity, display.opacity);
}
