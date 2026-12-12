// m: viewBasis (sky unit vector to view space: centre +x, east +y, north +z, Aladin's roll applied), built in f64.
// p: (fov rad, 0, width CSS px, height CSS px).
struct View { m: mat3x3f, p: vec4f };
@group(0) @binding(0) var<uniform> view: View;

// Hammer-Aitoff (Aladin's AIT) without its sqrt(2), which cancels against the fov reference. Algebraic, no
// atan2/asin: Metal's f32 trig (fast-math) drifts ~0.9 device px at fov 0.25 deg, growing as 1/fov.
// cos(lam/2) by half-angle; sin(lam/2) = sin(lam) / (2 cos(lam/2)) avoids the 1 - cos(lam) cancellation.
fn aitoff(n: vec3f) -> vec2f {
    let cphi = length(n.xy);
    let ch = sqrt(0.5 * (1.0 + n.x / cphi));
    let sh = n.y / (cphi * 2.0 * ch);
    let d = sqrt(1.0 + cphi * ch);
    return vec2f(2.0 * cphi * sh, n.z) / d;
}

fn aitoffRef(lam: f32) -> f32 {
    return 2.0 * sin(0.5 * lam) / sqrt(1.0 + cos(0.5 * lam));
}

// Aladin scales so that longitude fov/2 on the central row lands on the canvas edge. `anchor` (= m * mesh anchor)
// comes from the CPU in f64, so the f32 error scales with the small offset, not with the whole unit vector.
fn skyToClip(anchor: vec3f, offset: vec3f) -> vec2f {
    let xy = aitoff(anchor + view.m * offset) / aitoffRef(0.5 * view.p.x);
    // East (+lon) to the left, north up; y rescaled from half-widths to half-heights.
    return vec2f(-xy.x, xy.y * view.p.z / view.p.w);
}
