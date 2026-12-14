// Local contrast's base: the base view's coverage-weighted log2 luma, blurred by a separable Gaussian of σ =
// contrast.sigmaPx base pixels, cut at LOCAL_CONTRAST_PAD_SIGMAS σ (the base's pad). Across reads the base view's display
// target (alpha the coverage w) and writes (Σ g·w·ℓ, Σ g·w); down blurs that pair. A tap past the target adds
// nothing, so r / g is the normalised convolution: coverage holes and the base's own edge drop out of the mean
// instead of pulling it toward black.
@group(0) @binding(0) var<uniform> contrast: Contrast;
@group(0) @binding(1) var source: texture_2d<f32>;

fn blurTap(at: vec2i, fromDisplay: bool) -> vec2f {
    let t = textureLoad(source, at, 0);
    if (fromDisplay) {
        return vec2f(t.a * logLuma(t.rgb), t.a);
    }
    return t.rg;
}

fn blur(pos: vec2f, along: vec2i, fromDisplay: bool) -> vec4f {
    let dims = vec2i(textureDimensions(source));
    let at = vec2i(pos);
    let sigma = contrast.sigmaPx;
    let reach = i32(ceil(LOCAL_CONTRAST_PAD_SIGMAS * sigma));
    var sum = vec2f(0.0);
    for (var i = -reach; i <= reach; i++) {
        let p = at + along * i;
        if (all(p >= vec2i(0)) && all(p < dims)) {
            let x = f32(i) / sigma;
            sum += exp(-0.5 * x * x) * blurTap(p, fromDisplay);
        }
    }
    return vec4f(sum, 0.0, 0.0);
}

@fragment fn fs_blurAcross(@builtin(position) pos: vec4f) -> @location(0) vec4f {
    return blur(pos.xy, vec2i(1, 0), true);
}

@fragment fn fs_blurDown(@builtin(position) pos: vec4f) -> @location(0) vec4f {
    return blur(pos.xy, vec2i(0, 1), false);
}
