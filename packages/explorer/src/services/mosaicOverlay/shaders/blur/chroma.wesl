// Chroma's box passes (spec C5): each coarse texel is the mean over the f × f block of screen texels it spans (texel t
// spans the screen from t · f) of the main view's display-linear colour as (rgb, Y(rgb)), each texel times its
// confidence, so a sliver or a hole tints no neighbour, and a saturated core (spec C14) neither greys its halo nor
// tints it with its one clipped filter's hue; 0 off the screen. The weight is per texel, so the block sum separates:
// across means f texels of a row into a ⌈W/f⌉ × H strip, down f strip texels into the coarse target, so no fragment
// loops more than f (a single f² loop cost 60 ms at fov 0.1°). The mean is the magnitude the output's B.a > LUMA_MIN
// and the fill's neutral test read. The generic blur then runs over it with texelTap.wgsl.
// x: the screen device px one coarse texel spans (ChromaFrame.factor).
@group(0) @binding(0) var<uniform> coarse: vec4f;
// Across: the main view's display target; down: the strip.
@group(0) @binding(1) var source: texture_2d<f32>;
// The main view's luminance target: a is Σ sat, its draws' feathered core weights.
@group(0) @binding(2) var luminance: texture_2d<f32>;

fn outside(at: vec2i) -> bool {
    return any(at < vec2i(0)) || any(at >= vec2i(textureDimensions(source)));
}

fn screenTexel(at: vec2i) -> vec4f {
    if (outside(at)) {
        return vec4f(0.0);
    }
    let t = textureLoad(source, at, 0);
    let sat = min(textureLoad(luminance, at, 0).a, 1.0);
    return vec4f(t.rgb, dot(t.rgb, LUMA)) * confidence(t.a) * (1.0 - sat);
}

@fragment fn fs_chromaBoxAcross(@builtin(position) pos: vec4f) -> @location(0) vec4f {
    let f = i32(coarse.x);
    let at = vec2i(pos.xy);
    var sum = vec4f(0.0);
    for (var i = 0; i < f; i++) {
        sum += screenTexel(vec2i(at.x * f + i, at.y));
    }
    return sum / f32(f);
}

@fragment fn fs_chromaBoxDown(@builtin(position) pos: vec4f) -> @location(0) vec4f {
    let f = i32(coarse.x);
    let at = vec2i(pos.xy);
    var sum = vec4f(0.0);
    for (var j = 0; j < f; j++) {
        let s = vec2i(at.x, at.y * f + j);
        if (!outside(s)) {
            sum += textureLoad(source, s, 0);
        }
    }
    return sum / f32(f);
}
