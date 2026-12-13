// Fullscreen pass over the composite pair: weighted mean, Screen, Lupton or colormap, luminance and gain, written
// display-linear into the display target with alpha the coverage (1, or 0 where no data); the output pass finishes.
@group(0) @binding(0) var<uniform> display: Display;
@group(0) @binding(1) var summed: texture_2d<f32>;
@group(0) @binding(2) var softnesses: texture_2d<f32>;
@group(0) @binding(3) var luminance: texture_2d<f32>;

@fragment fn fs_resolve(@builtin(position) pos: vec4f) -> @location(0) vec4f {
    let at = vec2i(pos.xy);
    let s = textureLoad(summed, at, 0);
    if (s.a <= 0.0) {
        return vec4f(0.0); // no data: the output pass leaves Aladin showing through
    }
    let c = resolveColour(s, textureLoad(softnesses, at, 0).r, textureLoad(luminance, at, 0), display);
    // Gain is exposure, so it runs here, before the output pass's hue-preserving clip: a gain below 1 brings a
    // clipped core back.
    return vec4f(c * display.gain, 1.0);
}
