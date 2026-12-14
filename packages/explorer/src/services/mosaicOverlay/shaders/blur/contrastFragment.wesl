// Local contrast's across blur: the base view's coverage-weighted log2 luma (Σ w·ℓ, Σ w), read from its display
// target (alpha the coverage w), 0 past its edge, cut at the base's pad (LOCAL_CONTRAST_PAD_SIGMAS σ), so r / g is
// the base's normalised convolution.
import package::blur::io::FullscreenOut;
import package::lib::blur::{BlurFrame, blurReach, gaussianWeight, outsideTexture};
import package::lib::pixel::logLuma;

@group(0) @binding(0) var<uniform> frame: BlurFrame;
@group(0) @binding(1) var source: texture_2d<f32>;

fn logLumaTap(texel: vec2i) -> vec4f {
    if (outsideTexture(source, texel)) {
        return vec4f(0.0);
    }
    let shown = textureLoad(source, texel, 0);
    return vec4f(shown.a * logLuma(shown.rgb), shown.a, 0.0, 0.0);
}

fn blur(pos: vec2f, along: vec2i) -> vec4f {
    let centre = vec2i(pos);
    let sigma = frame.sigmaPx;
    let reach = blurReach(sigma);
    var sum = vec4f(0.0);
    for (var offset = -reach; offset <= reach; offset++) {
        sum += gaussianWeight(offset, sigma) * logLumaTap(centre + along * offset);
    }
    return sum;
}

@fragment fn fsAcross(in: FullscreenOut) -> @location(0) vec4f {
    return blur(in.pos.xy, vec2i(1, 0));
}
