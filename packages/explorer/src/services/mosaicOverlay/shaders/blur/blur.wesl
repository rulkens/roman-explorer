// The separable Gaussian every blur runs, unnormalised: Σ g · tap over ±BLUR_REACH_SIGMAS σ along one axis, σ =
// frame.sigmaPx target pixels. Each tap's module owns its bindings and loop (texelTap, contrast) and reads its source
// as 0 past the edge, so a blur of (Σ w·x, Σ w) is a normalised convolution: holes and edges drop out of the mean.
fn blurReach(sigmaPx: f32) -> i32 {
    return i32(ceil(BLUR_REACH_SIGMAS * sigmaPx));
}

// The weight of the tap `step` texels from the centre; its expression order is the arithmetic every blur compiles.
fn gaussianWeight(step: i32, sigmaPx: f32) -> f32 {
    let x = f32(step) / sigmaPx;
    return exp(-0.5 * x * x);
}

fn outsideTexture(tex: texture_2d<f32>, texel: vec2i) -> bool {
    return any(texel < vec2i(0)) || any(texel >= vec2i(textureDimensions(tex)));
}

fn texelOrZero(tex: texture_2d<f32>, texel: vec2i) -> vec4f {
    if (outsideTexture(tex, texel)) {
        return vec4f(0.0);
    }
    return textureLoad(tex, texel, 0);
}
