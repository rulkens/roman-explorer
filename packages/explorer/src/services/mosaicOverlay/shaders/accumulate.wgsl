// One draw per chunk or preview x layer, summed (blend one/one) into the rgba16float target: rgb the weighted
// values, alpha the weight, so the resolve can divide overlaps back to a mean.
struct Layer {
    anchor: vec3f,
    tileOffset: f32,
    weight: vec3f,
    sky: f32,
    spread: f32,
    filterGain: f32,
    preview: f32,
};
@group(0) @binding(1) var<uniform> display: Display;
@group(1) @binding(0) var<uniform> layer: Layer;
@group(1) @binding(1) var values: texture_2d<f32>;

// CHUNK_GUTTER (= GUTTER_PX) is prepended by overlayShaders.constants: a chunk carries a ring of its
// neighbours' pixels; a preview none.

struct VOut { @builtin(position) pos: vec4f, @location(0) uv: vec2f };

@vertex fn vs_accumulate(@location(0) offset: vec3f, @location(1) uv: vec2f) -> VOut {
    return VOut(vec4f(skyToClip(layer.anchor, offset), 0.0, 1.0), uv);
}

@fragment fn fs_accumulate(in: VOut) -> @location(0) vec4f {
    let isPreview = layer.preview > 0.5;
    // A saturated pixel is the raw value whose n below is the stretch's white: drawn white, not as a hole.
    let saturated = layer.sky + layer.tileOffset + display.white * layer.spread / layer.filterGain;
    let s = sampleFinite(values, in.uv, select(CHUNK_GUTTER, 0i, isPreview), saturated);
    if (s.y <= 0.0) {
        discard;
    }
    // A preview's sky and spread re-express the float normalisation on its 0-1 scale (previewLevels), so it
    // stretches like the floats that replace it. add stretches each layer here; lupton the summed intensity in the resolve.
    let n = (s.x - layer.tileOffset - layer.sky) / layer.spread * layer.filterGain;
    let v = select(n, stretch(n, display), display.combine == COMBINE_ADD);
    return vec4f(layer.weight * v, (layer.weight.x + layer.weight.y + layer.weight.z) / 3.0);
}
