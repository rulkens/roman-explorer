// One draw per chunk or preview x layer, summed (blend one/one) into two targets: rgba16float with rgb the
// weighted values and alpha the weight, so the resolve can divide overlaps back to a mean; r16float with the
// weighted softness, so the resolve's Lupton stretch uses the same mean softness.
struct Layer {
    anchor: vec3f,
    tileOffset: f32,
    weight: vec3f,
    sky: f32,
    spread: f32,
    filterGain: f32,
    preview: f32,
    coreRect: vec4f,
};
@group(0) @binding(1) var<uniform> display: Display;
@group(1) @binding(0) var<uniform> layer: Layer;
@group(1) @binding(1) var values: texture_2d<f32>;
// 6x6 σ grids (MJy/sr, NaN = none) over the whole core; a preview binds a 1x1 NaN to both. The fade tests S/N on
// the drawn level's; the stretch takes level 0's, so the softness holds when a finer level replaces a coarser one
// (a finer level's σ is ~1.5x its coarser neighbour's: a visible jump at every swap).
@group(1) @binding(2) var sigmas: texture_2d<f32>;
@group(1) @binding(3) var stretchSigmas: texture_2d<f32>;

// CHUNK_GUTTER (= GUTTER_PX) is prepended by overlayShaders.constants: a chunk carries a ring of its
// neighbours' pixels; a preview none.

struct VOut { @builtin(position) pos: vec4f, @location(0) uv: vec2f };
struct FOut { @location(0) sum: vec4f, @location(1) softness: f32 };

@vertex fn vs_accumulate(@location(0) offset: vec3f, @location(1) uv: vec2f) -> VOut {
    return VOut(vec4f(skyToClip(layer.anchor, offset), 0.0, 1.0), uv);
}

@fragment fn fs_accumulate(in: VOut) -> FOut {
    let isPreview = layer.preview > 0.5;
    // A saturated pixel is the raw value whose n below is the stretch's white: drawn white, not as a hole.
    let saturated = layer.sky + layer.tileOffset + display.white * layer.spread / layer.filterGain;
    let s = sampleFinite(values, in.uv, select(CHUNK_GUTTER, 0i, isPreview), saturated);
    if (s.y <= 0.0) {
        discard;
    }
    // A preview's sky and spread re-express the float normalisation on its 0-1 scale (previewLevels), so it
    // stretches like the floats that replace it. add stretches each layer here; lupton the summed intensity in the resolve.
    let above = s.x - layer.tileOffset - layer.sky;
    var n = above / layer.spread * layer.filterGain;
    let coreUv = layer.coreRect.xy + in.uv * layer.coreRect.zw;
    let sigma = sampleFinite(sigmas, coreUv, 0i, 0.0);
    if (display.fade == FADE_ON && sigma.y > 0.0) {
        n *= smoothstep(0.0, display.fadeK, above / sigma.x);
    }
    // σ in MJy/sr goes through the same normalisation as the value, so the knee sits noiseSigmas σ above the sky.
    let stretchSigma = sampleFinite(stretchSigmas, coreUv, 0i, 0.0);
    let noiseSoft = display.noiseSigmas * stretchSigma.x / layer.spread * layer.filterGain;
    let soft = select(display.softness, noiseSoft, display.soften == SOFTEN_NOISE && stretchSigma.y > 0.0);
    let v = select(n, stretch(n, display, soft), display.combine == COMBINE_ADD);
    let w = (layer.weight.x + layer.weight.y + layer.weight.z) / 3.0;
    return FOut(vec4f(layer.weight * v, w), soft * w);
}
