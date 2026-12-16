// Runs lib/sampling.wesl's sampleFinite on two neighbouring chunks at the one sky point where they meet: chunk A at
// uv x 1, chunk B at uv x 0, at two heights.
import package::lib::constants::GUTTER_PX;
import package::lib::sampling::sampleFinite;

@group(0) @binding(10) var chunkA: texture_2d<f32>;
@group(0) @binding(11) var maskA: texture_2d<u32>;
@group(0) @binding(12) var chunkB: texture_2d<f32>;
@group(0) @binding(13) var maskB: texture_2d<u32>;
@group(0) @binding(14) var<storage, read_write> sats: array<f32>;
@group(0) @binding(15) var<uniform> heights: vec4f;

@compute @workgroup_size(1) fn probe() {
    for (var row = 0; row < 2; row++) {
        sats[2 * row] = sampleFinite(chunkA, maskA, vec2f(1.0, heights[row]), GUTTER_PX, 1.0).z;
        sats[2 * row + 1] = sampleFinite(chunkB, maskB, vec2f(0.0, heights[row]), GUTTER_PX, 1.0).z;
    }
}
