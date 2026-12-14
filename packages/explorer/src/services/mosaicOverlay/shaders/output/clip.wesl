// The encoded output's 8-bit levels and the clip overlay (spec C1, C4, C5). Plain functions: the counting's atomics
// stay with their arrays in histogram/compute.wesl, as an atomic buffer cannot be passed to a function.
import package::lib::constants::{CLIP_INSPECT_HIGHLIGHTS, CLIP_INSPECT_SHADOWS, CLIP_TINT_HIGHLIGHTS, CLIP_TINT_SHADOWS};

// The canvas's top unorm8 level. `round` ties to even where the unorm conversion rounds to nearest: the two differ
// only on a value exactly half way between levels.
const LEVEL_TOP = 255u;

fn clipLevels(colour: vec3f) -> vec3u {
    return vec3u(round(clamp(colour, vec3f(0.0), vec3f(1.0)) * f32(LEVEL_TOP)));
}

fn anyCrushed(levels: vec3u) -> bool {
    return any(levels == vec3u(0u));
}

fn anyBlown(levels: vec3u) -> bool {
    return any(levels == vec3u(LEVEL_TOP));
}

// The blown end is checked last, so a pixel clipped at both ends takes the highlight tint.
fn clipTint(colour: vec3f, levels: vec3u, inspect: u32) -> vec3f {
    var tinted = colour;
    if ((inspect & CLIP_INSPECT_SHADOWS) != 0u && anyCrushed(levels)) {
        tinted = CLIP_TINT_SHADOWS;
    }
    if ((inspect & CLIP_INSPECT_HIGHLIGHTS) != 0u && anyBlown(levels)) {
        tinted = CLIP_TINT_HIGHLIGHTS;
    }
    return tinted;
}
