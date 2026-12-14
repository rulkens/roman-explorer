// The fullscreen passes' vertex stage (composite, resolve, output): one triangle over clip (-1,-1), (3,-1),
// (-1,3) covers the target with no diagonal seam.
@vertex fn vs_fullscreen(@builtin(vertex_index) i: u32) -> @builtin(position) vec4f {
    return vec4f(vec2f(f32((i << 1u) & 2u), f32(i & 2u)) * 2.0 - 1.0, 0.0, 1.0);
}
