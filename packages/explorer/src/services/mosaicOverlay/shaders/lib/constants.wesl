// Every TS-owned value the shaders read, hand-mirrored under its TS export's name; TS is authoritative. Keep each
// literal's text and its typed or untyped form: an untyped const is abstract and converts at use, so retyping it
// as f32 changes the rounding.

// data: source.constants, levels.constants (a chunk carries a GUTTER_PX ring of its neighbours' pixels).
const MASK_SATURATED: u32 = 1u;
const GUTTER_PX = 1i;

// mosaicOverlay.constants
const SAT_FULL_PX: f32 = 0.7071067811865476;
const SAT_FEATHER_PX: f32 = 1.5;
const SCREEN_MAX = 0.999;
const LUMA = vec3f(0.2126, 0.7152, 0.0722);
const LUMA_MIN = 0.00001;
const CHROMA_SNR_CAP: f32 = 100;
const CONTRAST_PIVOT = 0.5;
const CHROMA_MAX = 0.33;
const CORE_WHITE_LUMA_LOW: f32 = 0.8;
const CORE_WHITE_LUMA_HIGH: f32 = 0.95;

// utils/display: display.constants, frame/frame.constants
const LOCAL_CONTRAST_FLOOR: f32 = 0.0001;
const BALANCE_MIN_SPAN: f32 = 0.0001;
const COVERAGE_LOW: f32 = 0.5;
const COVERAGE_FULL: f32 = 0.99;
const LOCAL_CONTRAST_PAD_SIGMAS: f32 = 3;

// mosaicOverlay.constants' display-row codes: CURVE_CODES, COMBINE_CODES, COLORMAP_CODES, SOFTEN_CODES.
const CURVE_LINEAR = 1u;
const CURVE_LOG = 2u;
const COMBINE_LUPTON = 0u;
const COMBINE_SCREEN = 2u;
const COLORMAP_AFMHOT = 1u;
const COLORMAP_GREY = 2u;
const SOFTEN_NOISE = 1u;
