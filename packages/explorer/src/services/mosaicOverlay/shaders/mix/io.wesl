// Byte-layout contract with packDisplay's Group and Anchor records and the mix's targets.
// Group, composite g1 b0, dynamic offset at a 256 B stride (16 B): weight vec3f @0.
// Anchor, anchor g0 b1, a storage array at a 48 B stride: weight vec3f @0 (its group's), group i32 @12, sky @16,
//   low @20, spread @24, stretchSigma @28, luminance @32 (its layer's weight).
// CompositeOut → resolve g0 b1, b2, b5: sum rgba16float (weighted rgb, screen: Σ −ln(1 − weighted rgb); alpha
//   the weight), softness r16float Σ softness · mean(weight), weakest r16float (blend min over the groups' mean SNR,
//   cleared to CHROMA_SNR_CAP). Anchor target → resolve g0 b4: rgba16float 2×1, the sky anchor's display-linear rgb
//   at x 0, the white's at x 1. Display target (resolve's) → output g0 b1 (the main view's) and contrast-across g0 b1
//   (the base view's): rgba16float display-linear rgb (combine, luminance, balance, chroma fade, gain), alpha the
//   coverage, the share of the mix's colour weight with data (0 = none).
struct FullscreenOut { @builtin(position) pos: vec4f };

struct Group {
    weight: vec3f,
};

struct Anchor {
    weight: vec3f,
    group: i32,
    sky: f32,
    low: f32,
    spread: f32,
    stretchSigma: f32,
    luminance: f32,
};

struct CompositeOut { @location(0) sum: vec4f, @location(1) softness: f32, @location(2) weakest: f32 };
