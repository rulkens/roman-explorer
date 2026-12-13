// One draw per chunk or preview x layer, one colour group per pass, summed (blend one/one) into the group target:
// r the normalised value n, g 1 (a finite sample), b its softness. The composite divides by g, so overlapping draws
// and a group's members average, and stretches the mean.
struct Layer {
    anchor: vec3f,
    tileOffset: f32,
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
    let v = s.x - layer.tileOffset;
    var n = normalisedSample(v, layer.sky, layer.spread, layer.filterGain);
    if (display.fade == FADE_ON && hasSigma(layer.fadeSigma)) {
        // The fade reads the ungained sample against the filter's own noise.
        n *= smoothstep(0.0, display.fadeK, normalisedSample(v, layer.sky, layer.spread, 1.0) / layer.fadeSigma);
    }
    return vec4f(n, 1.0, sampleSoftness(layer.stretchSigma, display), 0.0);
}
