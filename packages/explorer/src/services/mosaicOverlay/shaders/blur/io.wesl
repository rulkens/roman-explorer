// Byte-layout contract with LOCAL_CONTRAST_TARGET, CHROMA_TARGET and the output pass that samples them.
// Each blur's across writes the target its down reads at g0 b1.
// Local contrast's down target → output g0 b3 (sampled through g0 b4): rg16float r Σ g·w·ℓ, g Σ g·w.
// Chroma: each box-across writes a ⌈W/f⌉ × H strip, its box-down the coarse target the generic blur's across reads
//   and its down rewrites → output g0 b6 (colour noise) and g0 b8 (the fill), sampled through g0 b4: rgba16float
//   Σ g·mean(w·(rgb, Y)), w the confidence × (1 − min(sat, 1)).
struct FullscreenOut { @builtin(position) pos: vec4f };
