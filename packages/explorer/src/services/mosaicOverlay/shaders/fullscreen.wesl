// The fullscreen passes' vertex stage: one triangle over clip (-1,-1), (3,-1), (-1,3) covers the target with no
// diagonal seam. FullscreenOut is the only varying; every fullscreen fragment reads in.pos.
fn fullscreenClip(vertexIndex: u32) -> vec4f {
    return vec4f(vec2f(f32((vertexIndex << 1u) & 2u), f32(vertexIndex & 2u)) * 2.0 - 1.0, 0.0, 1.0);
}

struct FullscreenOut { @builtin(position) pos: vec4f };

@vertex fn vs(@builtin(vertex_index) vertexIndex: u32) -> FullscreenOut {
    return FullscreenOut(fullscreenClip(vertexIndex));
}
