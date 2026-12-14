// Chroma's across tap (spec C5): the main view's display-linear colour around this coarse texel's centre, bilinear by
// hand over the four nearest screen texels, as (rgb, Y(rgb)) times the texel's confidence, so a sliver or a hole
// tints no neighbour, and a saturated core (spec C14) neither greys its halo nor tints it with its one clipped filter's
// hue; 0 off the screen. At factor 2 that
// is the exact 2×2 box; coarser, a bilinear magnification, already smooth. The output's B.rgb / B.a is then a chroma
// whose luma is 1.
@group(0) @binding(1) var source: texture_2d<f32>;
// x: the screen device px one coarse texel spans (ChromaFrame.factor).
@group(0) @binding(2) var<uniform> coarse: vec4f;
// The main view's luminance target: a is Σ sat, its draws' feathered core weights.
@group(0) @binding(3) var luminance: texture_2d<f32>;

fn screenTexel(at: vec2i) -> vec4f {
    if (any(at < vec2i(0)) || any(at >= vec2i(textureDimensions(source)))) {
        return vec4f(0.0);
    }
    let t = textureLoad(source, at, 0);
    let sat = min(textureLoad(luminance, at, 0).a, 1.0);
    return vec4f(t.rgb, dot(t.rgb, LUMA)) * confidence(t.a) * (1.0 - sat);
}

fn blurTap(at: vec2i) -> vec4f {
    // The texel's centre on the screen, in texel-centre coordinates.
    let p = (vec2f(at) + 0.5) * coarse.x - 0.5;
    let base = vec2i(floor(p));
    let w = p - floor(p);
    let top = mix(screenTexel(base), screenTexel(base + vec2i(1, 0)), w.x);
    let bottom = mix(screenTexel(base + vec2i(0, 1)), screenTexel(base + vec2i(1, 1)), w.x);
    return mix(top, bottom, w.y);
}
