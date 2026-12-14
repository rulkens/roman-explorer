// The down pass's tap: the across target's texel as it is, 0 past its edge.
@group(0) @binding(1) var source: texture_2d<f32>;

fn blurTap(at: vec2i) -> vec4f {
    if (any(at < vec2i(0)) || any(at >= vec2i(textureDimensions(source)))) {
        return vec4f(0.0);
    }
    return textureLoad(source, at, 0);
}
