// Byte-layout contract with packBlurFrame: BlurFrame, a blur's row (32 B): uvScale vec2f @0, uvOffset vec2f @8,
// sigmaPx @16. Bound at each blur pass's g0 b0, and at output g0 b2 (local contrast), b5 (chroma), b7 (the fill).
// A screen pixel p reads the blurred target at uv p · uvScale + uvOffset; σ in target pixels.
//
// The separable Gaussian every blur runs, unnormalised: Σ g · tap over ±LOCAL_CONTRAST_PAD_SIGMAS σ along one axis,
// σ = the pass's sigmaPx. Each tap fragment (blur/texelFragment, blur/contrastFragment) owns its bindings and loop,
// and every reader (chroma's boxes too) takes its source as 0 past the edge, so a blur of (Σ w·x, Σ w) is a
// normalised convolution: holes and edges drop out of the mean.
import package::lib::constants::LOCAL_CONTRAST_PAD_SIGMAS;

struct BlurFrame {
    uvScale: vec2f,
    uvOffset: vec2f,
    sigmaPx: f32,
};

// Every blur reaches as far as the base view's pad, so a base edge pixel's blur is real sky (contrastFrame).
fn blurReach(sigmaPx: f32) -> i32 {
    return i32(ceil(LOCAL_CONTRAST_PAD_SIGMAS * sigmaPx));
}

// Keep this expression order: gpu-check pins the f32 rounding it compiles to.
fn gaussianWeight(step: i32, sigmaPx: f32) -> f32 {
    let offsetSigmas = f32(step) / sigmaPx;
    return exp(-0.5 * offsetSigmas * offsetSigmas);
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
