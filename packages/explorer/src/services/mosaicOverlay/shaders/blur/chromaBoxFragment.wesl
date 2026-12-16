// Chroma's box passes (spec C5): each coarse texel is the mean over the f × f block of screen texels it spans of the
// main view's display-linear colour as (rgb, Y(rgb)), each texel times its confidence, so a sliver or a hole tints no
// neighbour, and a saturated core (spec C14) neither greys its halo nor tints it with its one clipped filter's hue; 0
// off the screen. Texel t spans the window from t · f − phase, so the grid is the whole frame's at any window origin.
// The weight is per texel, so the block sum separates: across means f texels of a row into a ⌈(phase + W)/f⌉ × H
// strip, down f strip texels into the coarse target, so no fragment loops more than f (a single f² loop cost 60 ms at
// fov 0.1°). The mean is the magnitude the output's B.a > LUMA_MIN and the fill's neutral test read. The generic blur
// then runs over it with texelFragment.wesl.
import package::blur::io::FullscreenOut;
import package::lib::blur::outsideTexture;
import package::lib::constants::LUMA;
import package::lib::pixel::confidence;

// x: the screen device px one coarse texel spans (ChromaFrame.factor); yz: ChromaFrame.phase, the window px its origin
// sits into its coarse texel.
@group(0) @binding(0) var<uniform> coarse: vec4f;
// Across: the main view's display target; down: the strip.
@group(0) @binding(1) var source: texture_2d<f32>;
// The main view's luminance target: a is Σ sat, its draws' feathered core weights.
@group(0) @binding(2) var luminance: texture_2d<f32>;

fn screenTexel(texel: vec2i) -> vec4f {
    if (outsideTexture(source, texel)) {
        return vec4f(0.0);
    }
    let shown = textureLoad(source, texel, 0);
    let sat = min(textureLoad(luminance, texel, 0).a, 1.0);
    return vec4f(shown.rgb, dot(shown.rgb, LUMA)) * confidence(shown.a) * (1.0 - sat);
}

@fragment fn fsAcross(in: FullscreenOut) -> @location(0) vec4f {
    let factor = i32(coarse.x);
    let phase = i32(coarse.y);
    let texel = vec2i(in.pos.xy);
    var sum = vec4f(0.0);
    for (var offset = 0; offset < factor; offset++) {
        sum += screenTexel(vec2i(texel.x * factor + offset - phase, texel.y));
    }
    return sum / f32(factor);
}

@fragment fn fsDown(in: FullscreenOut) -> @location(0) vec4f {
    let factor = i32(coarse.x);
    let phase = i32(coarse.z);
    let texel = vec2i(in.pos.xy);
    var sum = vec4f(0.0);
    for (var offset = 0; offset < factor; offset++) {
        let stripTexel = vec2i(texel.x, texel.y * factor + offset - phase);
        if (!outsideTexture(source, stripTexel)) {
            sum += textureLoad(source, stripTexel, 0);
        }
    }
    return sum / f32(factor);
}
