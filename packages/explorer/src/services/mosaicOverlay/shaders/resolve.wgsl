// Fullscreen pass over the composite pair: weighted mean, Screen, Lupton or colormap, luminance, balance, chroma fade
// and gain,
// written display-linear into the display target with alpha the coverage, the share of the mix's colour weight with
// data (balanced weights sum to 1 over the groups; 0 = no data); the output pass finishes.
@group(0) @binding(0) var<uniform> display: Display;
@group(0) @binding(1) var summed: texture_2d<f32>;
@group(0) @binding(2) var softnesses: texture_2d<f32>;
@group(0) @binding(3) var luminance: texture_2d<f32>;
@group(0) @binding(4) var anchors: texture_2d<f32>;
@group(0) @binding(5) var weakestSnr: texture_2d<f32>;

// Two-point balance per channel (spec "Balance"): the sky anchor s lands on neutral grey at its own luma, the white
// anchor w on neutral at its. A channel whose anchors lie closer than BALANCE_MIN_SPAN has nothing to balance.
fn balanceColour(c: vec3f, s: vec3f, w: vec3f) -> vec3f {
    let ys = dot(s, LUMA);
    let span = w - s;
    let live = abs(span) >= vec3f(BALANCE_MIN_SPAN);
    let mapped = ys + (c - s) * (dot(w, LUMA) - ys) / select(vec3f(1.0), span, live);
    return select(c, mapped, live);
}

@fragment fn fs_resolve(@builtin(position) pos: vec4f) -> @location(0) vec4f {
    let at = vec2i(pos.xy);
    let s = textureLoad(summed, at, 0);
    let l = textureLoad(luminance, at, 0);
    if (s.a <= 0.0) {
        return vec4f(0.0); // no data: the output pass leaves Aladin showing through
    }
    var c = resolveColour(s, textureLoad(softnesses, at, 0).r, l, display);
    // Balance off: the anchor texels are whatever a past frame left, so they are not read into the colour.
    let sky = textureLoad(anchors, vec2i(0, 0), 0).rgb;
    let white = textureLoad(anchors, vec2i(1, 0), 0).rgb;
    c = select(c, balanceColour(c, sky, white), display.balanceOn > 0.5);
    // Chroma fade: grey at the pixel's own luma where the weakest group's SNR is low. The select keeps smoothstep off
    // its undefined equal edges at chromaFade 0.
    let weakest = textureLoad(weakestSnr, at, 0).r;
    let f = select(1.0, smoothstep(0.0, display.chromaFade, weakest), display.chromaFade > 0.0);
    c = mix(vec3f(dot(c, LUMA)), c, f);
    // Gain is exposure, so it runs here, before the output pass's hue-preserving clip: a gain below 1 brings a
    // clipped core back.
    return vec4f(c * display.gain, s.a);
}
