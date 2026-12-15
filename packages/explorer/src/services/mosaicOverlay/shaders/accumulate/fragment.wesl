// One draw per chunk x layer, one colour group per pass, summed (blend one/one) into the group target: r the normalised
// value n, g 1 (a finite sample), b its softness, a its colour SNR. The composite divides by g, so overlapping draws and
// a group's members average, and stretches the mean. The same sample times the layer's luminance weight sums into the
// luminance target, so luminance needs no pass of its own; its alpha sums every draw's sat (the feathered core weight),
// whatever the layer's luminance weight, for the chroma taps and the output's white cores (spec C14).
import package::accumulate::io::{AccumulateOut, Layer, VOut};
import package::lib::constants::{CHROMA_SNR_CAP, GUTTER_PX};
import package::lib::display::{Display, FADE_ON};
import package::lib::pixel::{hasSigma, memberSample, normalisedSample, rawAt};
import package::lib::sampling::sampleFinite;

@group(0) @binding(1) var<uniform> display: Display;
@group(1) @binding(0) var<uniform> layer: Layer;
// The chunk's r16float values ('unfilterable-float') and its r8uint mask, laid out like the values.
@group(1) @binding(1) var values: texture_2d<f32>;
@group(1) @binding(2) var mask: texture_2d<u32>;

@fragment fn fs(in: VOut) -> AccumulateOut {
    let background = dot(layer.background, vec3f(1.0, in.uv - 0.5));
    let gain = layer.filterGain * exp2(display.exposure);
    // A saturated pixel is the raw value whose normalised value is the stretch's white: drawn white, not as a hole.
    let saturated = rawAt(display.white, layer.sky + background, layer.spread, gain);
    let sampled = sampleFinite(values, mask, in.uv, GUTTER_PX, saturated);
    if (sampled.y <= 0.0) {
        discard;
    }
    let value = sampled.x - background;
    var normalised = normalisedSample(value, layer.sky, layer.spread, gain);
    let ungained = normalisedSample(value, layer.sky, layer.spread, 1.0);
    if (display.fade == FADE_ON && hasSigma(layer.fadeSigma)) {
        // The fade reads the ungained sample against the filter's own noise.
        normalised *= smoothstep(0.0, display.fadeK, ungained / layer.fadeSigma);
    }
    let sample = memberSample(normalised, layer.stretchSigma, display);
    // Colour SNR for the chroma fade: the ungained sample against the drawn level's σ, capped so a sum stays finite in
    // half floats; a filter without σ claims the cap, so it never greys its group.
    let snr = clamp(ungained / layer.fadeSigma, -CHROMA_SNR_CAP, CHROMA_SNR_CAP);
    let colourSnr = select(CHROMA_SNR_CAP, snr, hasSigma(layer.fadeSigma));
    return AccumulateOut(vec4f(sample, colourSnr), vec4f(layer.luminance * sample, sampled.z));
}
