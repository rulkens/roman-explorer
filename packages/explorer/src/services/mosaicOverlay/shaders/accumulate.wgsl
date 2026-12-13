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
    // The filter's pooled σ over its spread (normalised, gain not applied), NaN = not pooled: one number per filter
    // and level for the whole mosaic, so softness and fade match across every boundary. The stretch takes level 0's,
    // so the softness holds at a level swap; the fade the drawn level's.
    stretchSigma: f32,
    fadeSigma: f32,
};
@group(0) @binding(1) var<uniform> display: Display;
@group(1) @binding(0) var<uniform> layer: Layer;
@group(1) @binding(1) var values: texture_2d<f32>;

// CHUNK_GUTTER (= GUTTER_PX) is prepended by overlayShaders.constants: a chunk carries a ring of its
// neighbours' pixels; a preview none.

struct VOut { @builtin(position) pos: vec4f, @location(0) uv: vec2f };
struct FOut { @location(0) sum: vec4f, @location(1) softness: f32 };

fn hasSigma(sigma: f32) -> bool {
    return isFiniteValue(sigma) && sigma > 0.0;
}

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
    let above = (s.x - layer.tileOffset - layer.sky) / layer.spread;
    var n = above * layer.filterGain;
    if (display.fade == FADE_ON && hasSigma(layer.fadeSigma)) {
        n *= smoothstep(0.0, display.fadeK, above / layer.fadeSigma);
    }
    let noiseSoft = display.noiseSigmas * layer.stretchSigma * layer.filterGain;
    let soft = select(display.softness, noiseSoft, display.soften == SOFTEN_NOISE && hasSigma(layer.stretchSigma));
    let v = select(n, stretch(n, display, soft), display.combine == COMBINE_ADD);
    let w = (layer.weight.x + layer.weight.y + layer.weight.z) / 3.0;
    return FOut(vec4f(layer.weight * v, w), soft * w);
}
