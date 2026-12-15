// Byte-layout contract with packDisplay: the display row, one uniform every pass but the blurs binds, at accumulate
// g0 b1 = composite g0 b0 = resolve g0 b0 = anchor g0 b0 = output g0 b0 (144 B):
//   curve u32 @0 (0 asinh, 1 linear, 2 log), combine u32 @4 (0 lupton, 1 add, 2 screen), colormap u32 @8 (0 none,
//   1 afmhot, 2 grey), black @12, white @16, softness @20, exposure @24 (stops), opacity @28, soften u32 @32
//   (0 fixed, 1 noise), noiseSigmas @36, fade u32 @40 (0 off, 1 on), fadeK @44, lumAmount @48 (0 = no luminance
//   step), curveY vec4f @64 and curveY4 @96 (the tone knots' output L), curveM vec4f @80 and curveM4 @100 (their
//   slopes), toneContrast @104, saturation @108, vibrance @112, balanceOn @116 (0 off, 1 on), contrastCompress @120,
//   contrastKnee @124, contrastDetail @128 (identity: 0, any, 1), chromaFade @132 (0 = off), clipInspect u32 @136
//   (the clip overlays: CLIP_INSPECT_SHADOWS 1 | CLIP_INSPECT_HIGHLIGHTS 2, 0 off), padded to 144 B.
//   The codes live in lib/constants.wesl; FADE_ON here has no TS twin (packDisplay writes a literal 1).
struct Display {
    curve: u32,
    combine: u32,
    colormap: u32,
    black: f32,
    white: f32,
    softness: f32,
    exposure: f32,
    opacity: f32,
    soften: u32,
    noiseSigmas: f32,
    fade: u32,
    fadeK: f32,
    lumAmount: f32,
    curveY: vec4f,
    curveM: vec4f,
    curveY4: f32,
    curveM4: f32,
    toneContrast: f32,
    saturation: f32,
    vibrance: f32,
    balanceOn: f32,
    contrastCompress: f32,
    contrastKnee: f32,
    contrastDetail: f32,
    chromaFade: f32,
    clipInspect: u32,
};

const FADE_ON = 1u;
