// The separable Gaussian every blur runs, unnormalised: Σ g · tap over ±BLUR_REACH_SIGMAS σ along one axis, σ =
// frame.sigmaPx target pixels. A module includes it with a `fn blurTap(at: vec2i) -> vec4f` that binds its sources
// from g0 b1 and returns 0 past them, so a blur of (Σ w·x, Σ w) is a normalised convolution: holes and edges drop out
// of the mean. Local contrast's across takes its own tap; chroma's across (after its box passes) and every down pass take
// texelTap.wgsl's pass-through.
@group(0) @binding(0) var<uniform> frame: BlurFrame;

fn blur(pos: vec2f, along: vec2i) -> vec4f {
    let at = vec2i(pos);
    let sigma = frame.sigmaPx;
    let reach = i32(ceil(BLUR_REACH_SIGMAS * sigma));
    var sum = vec4f(0.0);
    for (var i = -reach; i <= reach; i++) {
        let x = f32(i) / sigma;
        sum += exp(-0.5 * x * x) * blurTap(at + along * i);
    }
    return sum;
}

@fragment fn fs_blurAcross(@builtin(position) pos: vec4f) -> @location(0) vec4f {
    return blur(pos.xy, vec2i(1, 0));
}

@fragment fn fs_blurDown(@builtin(position) pos: vec4f) -> @location(0) vec4f {
    return blur(pos.xy, vec2i(0, 1));
}
