// The output histogram's count pass, run only when the readback will read (owner ruling 6): it recounts the screen's
// output colour through outputColour, the fragment's own function, so the counts are the bytes the screen shows.
// Group 0 is the output pass's group, the table in gpu/passes/outputGroupLayout.ts's doc comment; group 1 the bins
// (outputHistogramOf decodes them): words 0–255 red's pixels per level, 256–511 green's, 512–767 blue's, 768 the
// pixels with any channel at level 0, 769 at level 255. Each workgroup counts one HISTOGRAM_TILE_PX² tile into shared
// bins, then adds each non-zero word to the global bins once: a flat tile merges a few words, not ~5 per pixel.
import package::lib::blur::BlurFrame;
import package::lib::constants::{HISTOGRAM_HIGHLIGHTS_WORD, HISTOGRAM_LEVELS, HISTOGRAM_SHADOWS_WORD, HISTOGRAM_TILE_PX, HISTOGRAM_WORDS};
import package::lib::display::Display;
import package::output::clip::{anyBlown, anyCrushed, clipLevels};
import package::output::colour::outputColour;

@group(0) @binding(0) var<uniform> display: Display;
@group(0) @binding(1) var displayLinear: texture_2d<f32>;
@group(0) @binding(2) var<uniform> contrast: BlurFrame;
@group(0) @binding(3) var baseLuma: texture_2d<f32>;
@group(0) @binding(4) var blurSampler: sampler;
@group(0) @binding(5) var<uniform> chroma: BlurFrame;
@group(0) @binding(6) var chromaBlur: texture_2d<f32>;
@group(0) @binding(7) var<uniform> fill: BlurFrame;
@group(0) @binding(8) var fillBlur: texture_2d<f32>;
@group(0) @binding(9) var luminance: texture_2d<f32>;
@group(1) @binding(0) var<storage, read_write> bins: array<atomic<u32>, HISTOGRAM_WORDS>;

// The workgroup's side (@workgroup_size below); each invocation covers every WORKGROUP_SIDE-th pixel of the tile.
const WORKGROUP_SIDE = 16u;
const WORKGROUP_LANES = WORKGROUP_SIDE * WORKGROUP_SIDE;

// WGSL zero-initialises workgroup memory before the first invocation runs, so no clear here.
var<workgroup> tileBins: array<atomic<u32>, HISTOGRAM_WORDS>;

fn countPixel(pixel: vec2u) {
    let texel = textureLoad(displayLinear, vec2i(pixel), 0);
    if (texel.a <= 0.0) {
        return; // no data: the fragment draws nothing there
    }
    let centre = vec2f(pixel) + 0.5;
    let out = outputColour(
        centre,
        texel,
        display,
        contrast,
        baseLuma,
        blurSampler,
        chroma,
        chromaBlur,
        fill,
        fillBlur,
        luminance,
    );
    let levels = clipLevels(out);
    atomicAdd(&tileBins[levels.r], 1u);
    atomicAdd(&tileBins[HISTOGRAM_LEVELS + levels.g], 1u);
    atomicAdd(&tileBins[2u * HISTOGRAM_LEVELS + levels.b], 1u);
    if (anyCrushed(levels)) {
        atomicAdd(&tileBins[HISTOGRAM_SHADOWS_WORD], 1u);
    }
    if (anyBlown(levels)) {
        atomicAdd(&tileBins[HISTOGRAM_HIGHLIGHTS_WORD], 1u);
    }
}

@compute @workgroup_size(WORKGROUP_SIDE, WORKGROUP_SIDE)
fn count(
    @builtin(workgroup_id) tile: vec3u,
    @builtin(local_invocation_id) local: vec3u,
    @builtin(local_invocation_index) lane: u32,
) {
    let size = textureDimensions(displayLinear);
    let origin = tile.xy * HISTOGRAM_TILE_PX + local.xy;
    for (var row = 0u; row < HISTOGRAM_TILE_PX; row += WORKGROUP_SIDE) {
        for (var column = 0u; column < HISTOGRAM_TILE_PX; column += WORKGROUP_SIDE) {
            let pixel = origin + vec2u(column, row);
            if (all(pixel < size)) {
                countPixel(pixel);
            }
        }
    }
    workgroupBarrier();
    for (var word = lane; word < HISTOGRAM_WORDS; word += WORKGROUP_LANES) {
        let counted = atomicLoad(&tileBins[word]);
        if (counted != 0u) {
            atomicAdd(&bins[word], counted);
        }
    }
}
