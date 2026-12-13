// Fullscreen pass over the accumulate targets: weighted mean, Lupton or colormap, gain, sRGB, premultiplied out.
@group(0) @binding(0) var<uniform> display: Display;
@group(0) @binding(1) var summed: texture_2d<f32>;
@group(0) @binding(2) var softnesses: texture_2d<f32>;

@vertex fn vs_resolve(@builtin(vertex_index) i: u32) -> @builtin(position) vec4f {
    // One triangle over clip (-1,-1), (3,-1), (-1,3): covers the canvas with no diagonal seam.
    return vec4f(vec2f(f32((i << 1u) & 2u), f32(i & 2u)) * 2.0 - 1.0, 0.0, 1.0);
}

// The canvas format is 8-bit unorm (not -srgb), so the transfer curve is applied here.
fn srgbEncode(c: vec3f) -> vec3f {
    return select(1.055 * pow(c, vec3f(1.0 / 2.4)) - 0.055, 12.92 * c, c <= vec3f(0.0031308));
}

@fragment fn fs_resolve(@builtin(position) pos: vec4f) -> @location(0) vec4f {
    let s = textureLoad(summed, vec2i(pos.xy), 0);
    if (s.a <= 0.0) {
        return vec4f(0.0); // no data: Aladin shows through
    }
    var c = s.rgb / s.a;
    let mean = (c.r + c.g + c.b) / 3.0;
    if (display.combine != COMBINE_ADD) {
        // Lupton: stretch the shared intensity and scale every channel by the same factor. The channels scale
        // from black, not 0 (Lupton 2004 subtracts the sky), so the hue kept is that of the colour above black: a
        // black off 0 shifts the raw channel ratios, and a black below the sky lifts a pixel whose mean is
        // negative. The softness is the layers' weight-mean (display.softness everywhere in fixed mode).
        let soft = textureLoad(softnesses, vec2i(pos.xy), 0).r / s.a;
        let above = mean - display.black;
        c = select(vec3f(0.0), (c - display.black) * stretch(mean, display, soft) / above, above > 0.0);
    } else if (display.colormap == COLORMAP_AFMHOT) {
        c = clamp(vec3f(2.0 * mean, 2.0 * mean - 0.5, 2.0 * mean - 1.0), vec3f(0.0), vec3f(1.0));
    } else if (display.colormap == COLORMAP_GREY) {
        c = vec3f(mean);
    }
    // Past white, scale the pixel back as a whole (Lupton): clamping each channel turns a bright star's colour
    // into fringes of white and primaries.
    c *= display.gain;
    let peak = max(c.r, max(c.g, c.b));
    c = select(c, c / peak, peak > 1.0);
    c = srgbEncode(clamp(c, vec3f(0.0), vec3f(1.0)));
    return vec4f(c * display.opacity, display.opacity);
}
