// Byte-layout contract with packView: View, bound at accumulate g0 b0 and the projection probe's g0 b0 (80 B):
//   m mat3x3f @0 (three columns, each padded to 16 B), p vec4f @48, window vec4f @64.
// m: viewBasis (sky unit vector to view space: centre +x, east +y, north +z, Aladin's roll applied), built in f64.
// p: (fov rad, 0, width CSS px, height CSS px), the whole frame's.
// window: (scale x, scale y, offset x, offset y) taking the frame's clip to the target's, a pixel window of it;
//   the whole frame is (1, 1, 0, 0).
struct View { m: mat3x3f, p: vec4f, window: vec4f };

// Keeps the divisions below finite at the poles (cphi = 0) and the antipode (cosHalf = 0).
const TINY = 1e-30;
// Half-width of the culled band around the back meridian (lam = ±180°), as |unit.y|: ~0.3°, ten times a mesh
// quad (a 0.14° skycell over MESH_GRID = 8). A triangle across that seam has a vertex on each side and would
// span the whole ellipse; being smaller than the band, all its vertices are culled, so none of it draws.
const SEAM_BAND = 0.005;

// Hammer-Aitoff (Aladin's AIT) without its sqrt(2), which cancels against the fov reference. Algebraic, no
// atan2/asin: Metal's f32 trig (fast-math) drifts ~0.9 device px at fov 0.25 deg, growing as 1/fov.
// cos(lam/2) by half-angle; sin(lam/2) = sin(lam) / (2 cos(lam/2)) avoids the 1 - cos(lam) cancellation.
fn aitoff(unit: vec3f) -> vec2f {
    let cphi = max(length(unit.xy), TINY);
    let cosHalf = sqrt(max(0.0, 0.5 * (1.0 + unit.x / cphi)));
    let sinHalf = unit.y / max(cphi * 2.0 * cosHalf, TINY);
    let denominator = sqrt(1.0 + cphi * cosHalf);
    return vec2f(2.0 * cphi * sinHalf, unit.z) / denominator;
}

fn aitoffRef(lam: f32) -> f32 {
    return 2.0 * sin(0.5 * lam) / sqrt(1.0 + cos(0.5 * lam));
}

// Aladin scales so that longitude fov/2 on the central row lands on the canvas edge. `anchor` (= m * mesh anchor)
// comes from the CPU in f64, so the f32 error scales with the small offset, not with the whole unit vector.
// A vertex in the seam band gets z = 2 (past the far plane, w = 1): a triangle all of whose vertices are there
// is clipped away, and one that only touches the band keeps its true, same-side positions. The window rescales
// clip after the projection, never re-projects, so tiles of one frame share every vertex up to f32 rounding.
fn skyToClip(view: View, anchor: vec3f, offset: vec3f) -> vec4f {
    let unit = anchor + view.m * offset;
    let plane = aitoff(unit) / aitoffRef(0.5 * view.p.x);
    let culled = unit.x < 0.0 && abs(unit.y) < SEAM_BAND;
    // East (+lon) to the left, north up; y rescaled from half-widths to half-heights.
    let frameClip = vec2f(-plane.x, plane.y * view.p.z / view.p.w);
    return vec4f(frameClip * view.window.xy + view.window.zw, select(0.0, 2.0, culled), 1.0);
}
