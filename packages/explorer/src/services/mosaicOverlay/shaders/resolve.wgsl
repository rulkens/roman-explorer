// Fullscreen pass over the composite pair: weighted mean, Screen, Lupton or colormap, luminance, gain, tone and
// saturation (finish), sRGB, premultiplied out.
@group(0) @binding(0) var<uniform> display: Display;
@group(0) @binding(1) var summed: texture_2d<f32>;
@group(0) @binding(2) var softnesses: texture_2d<f32>;
@group(0) @binding(3) var luminance: texture_2d<f32>;

// The canvas format is 8-bit unorm (not -srgb), so the transfer curve is applied here.
fn srgbEncode(c: vec3f) -> vec3f {
    return select(1.055 * pow(c, vec3f(1.0 / 2.4)) - 0.055, 12.92 * c, c <= vec3f(0.0031308));
}

@fragment fn fs_resolve(@builtin(position) pos: vec4f) -> @location(0) vec4f {
    let s = textureLoad(summed, vec2i(pos.xy), 0);
    // Luminance: amount 0 (step absent) is the identity; g 0 is no luminance sample here.
    let l = textureLoad(luminance, vec2i(pos.xy), 0);
    let lit = display.lumAmount > 0.0 && l.g > 0.0;
    if (s.a <= 0.0 && !lit) {
        return vec4f(0.0); // no data: Aladin shows through
    }
    var c = vec3f(0.0);
    if (s.a > 0.0) {
        c = s.rgb / s.a;
        if (display.combine == COMBINE_SCREEN) {
            c = 1.0 - exp(-c);
        }
        let mean = (c.r + c.g + c.b) / 3.0;
        if (display.combine == COMBINE_LUPTON) {
            // Lupton: stretch the shared intensity and scale every channel by the same factor. The channels
            // scale from black, not 0 (Lupton 2004 subtracts the sky), so the hue kept is that of the colour above
            // black: a black off 0 shifts the raw channel ratios, and a black below the sky lifts a pixel whose
            // mean is negative. The softness is the groups' weight-mean (display.softness everywhere in fixed mode).
            let soft = textureLoad(softnesses, vec2i(pos.xy), 0).r / s.a;
            let above = mean - display.black;
            c = select(vec3f(0.0), (c - display.black) * stretch(mean, display, soft) / above, above > 0.0);
        } else if (display.colormap == COLORMAP_AFMHOT) {
            c = clamp(vec3f(2.0 * mean, 2.0 * mean - 0.5, 2.0 * mean - 1.0), vec3f(0.0), vec3f(1.0));
        } else if (display.colormap == COLORMAP_GREY) {
            c = vec3f(mean);
        }
    }
    // LRGB: the luminance filter's stretched mean sets the pixel's luma, its chromaticity kept (as Lupton keeps hue).
    // Where only one of the two landed it stands alone: colour as it is, luminance as grey.
    if (lit) {
        let y = dot(c, LUMA);
        let lum = stretch(l.r / l.g, display, l.b / l.g);
        let yt = select(lum, mix(y, lum, display.lumAmount), s.a > 0.0);
        c = select(vec3f(yt), c * yt / y, y > LUMA_MIN);
    }
    // Gain is exposure, so it runs before finish's hue-preserving clip: a gain below 1 brings a clipped core back.
    c = srgbEncode(finish(c * display.gain, display));
    return vec4f(c * display.opacity, display.opacity);
}
