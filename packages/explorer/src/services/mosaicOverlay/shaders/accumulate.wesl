// One draw per chunk x layer, one colour group per pass, summed (blend one/one) into the group target: r the normalised
// value n, g 1 (a finite sample), b its softness, a its colour SNR. The composite divides by g, so overlapping draws and
// a group's members average, and stretches the mean. The same sample times the layer's luminance weight sums into the
// luminance target, so luminance needs no pass of its own; its alpha sums every draw's sat (the feathered core weight),
// whatever the layer's luminance weight, for the chroma taps and the output's white cores (spec C14).
struct Layer {
    anchor: vec3f,
    luminance: f32,
    // The draw's background, MJy/sr: (constant, d/du, d/dv) over the chunk's interior uv, about its centre.
    background: vec3f,
    sky: f32,
    spread: f32,
    filterGain: f32,
    // The filter's pooled σ over its spread (normalised, gain not applied), NaN = not pooled: one number per filter
    // and level for the whole mosaic, so softness and fade match across every boundary. The stretch takes level 0's,
    // so the softness holds at a level swap; the fade the drawn level's.
    stretchSigma: f32,
    fadeSigma: f32,
};
@group(0) @binding(0) var<uniform> view: View;
@group(0) @binding(1) var<uniform> display: Display;
@group(1) @binding(0) var<uniform> layer: Layer;
@group(1) @binding(1) var values: texture_2d<f32>;
@group(1) @binding(2) var mask: texture_2d<u32>;

// CHUNK_GUTTER (= GUTTER_PX) is prepended by overlayShaders.constants: a chunk carries a ring of its
// neighbours' pixels.

struct VOut { @builtin(position) pos: vec4f, @location(0) uv: vec2f };

@vertex fn vs(@location(0) offset: vec3f, @location(1) uv: vec2f) -> VOut {
    return VOut(skyToClip(view, layer.anchor, offset), uv);
}

struct FOut { @location(0) members: vec4f, @location(1) luminance: vec4f };

@fragment fn fs(in: VOut) -> FOut {
    let background = dot(layer.background, vec3f(1.0, in.uv - 0.5));
    // A saturated pixel is the raw value whose n below is the stretch's white: drawn white, not as a hole.
    let saturated = rawAt(display.white, layer.sky + background, layer.spread, layer.filterGain);
    let s = sampleFinite(values, mask, in.uv, CHUNK_GUTTER, saturated);
    if (s.y <= 0.0) {
        discard;
    }
    let v = s.x - background;
    var n = normalisedSample(v, layer.sky, layer.spread, layer.filterGain);
    if (display.fade == FADE_ON && hasSigma(layer.fadeSigma)) {
        // The fade reads the ungained sample against the filter's own noise.
        n *= smoothstep(0.0, display.fadeK, normalisedSample(v, layer.sky, layer.spread, 1.0) / layer.fadeSigma);
    }
    let sample = memberSample(n, layer.stretchSigma, display);
    // Colour SNR for the chroma fade: the ungained sample against the drawn level's σ, capped so a sum stays finite in
    // half floats; a filter without σ claims the cap, so it never greys its group.
    let snr = clamp(normalisedSample(v, layer.sky, layer.spread, 1.0) / layer.fadeSigma, -CHROMA_SNR_CAP, CHROMA_SNR_CAP);
    let colourSnr = select(CHROMA_SNR_CAP, snr, hasSigma(layer.fadeSigma));
    return FOut(vec4f(sample, colourSnr), vec4f(layer.luminance * sample, s.z));
}
