// The down passes' and chroma's across blur: the source texel as it is, 0 past its edge.
import package::blur::io::FullscreenOut;
import package::lib::blur::{BlurFrame, blurReach, gaussianWeight, texelOrZero};

@group(0) @binding(0) var<uniform> frame: BlurFrame;
@group(0) @binding(1) var source: texture_2d<f32>;

fn blur(pos: vec2f, along: vec2i) -> vec4f {
    let centre = vec2i(pos);
    let sigma = frame.sigmaPx;
    let reach = blurReach(sigma);
    var sum = vec4f(0.0);
    for (var offset = -reach; offset <= reach; offset++) {
        sum += gaussianWeight(offset, sigma) * texelOrZero(source, centre + along * offset);
    }
    return sum;
}

@fragment fn fsAcross(in: FullscreenOut) -> @location(0) vec4f {
    return blur(in.pos.xy, vec2i(1, 0));
}

@fragment fn fsDown(in: FullscreenOut) -> @location(0) vec4f {
    return blur(in.pos.xy, vec2i(0, 1));
}
