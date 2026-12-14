// Local contrast's across tap: the base view's coverage-weighted log2 luma (Σ w·ℓ, Σ w), read from its display target
// (alpha the coverage w), 0 past its edge. blur.wgsl sums it, cut at the base's pad (BLUR_REACH_SIGMAS σ), so r / g
// is the base's normalised convolution.
@group(0) @binding(1) var source: texture_2d<f32>;

fn blurTap(at: vec2i) -> vec4f {
    if (any(at < vec2i(0)) || any(at >= vec2i(textureDimensions(source)))) {
        return vec4f(0.0);
    }
    let t = textureLoad(source, at, 0);
    return vec4f(t.a * logLuma(t.rgb), t.a, 0.0, 0.0);
}
