// The fullscreen passes' corner maths: one triangle over clip (-1,-1), (3,-1), (-1,3) covers the target with no
// diagonal seam. A plain function, as an imported @vertex may lose its name: each family's vertex.wesl wraps it.
fn fullscreenClip(vertexIndex: u32) -> vec4f {
    return vec4f(vec2f(f32((vertexIndex << 1u) & 2u), f32(vertexIndex & 2u)) * 2.0 - 1.0, 0.0, 1.0);
}
