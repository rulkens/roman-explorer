// Byte-layout contract with packDisplay's layer records, MESH_VERTEX_BUFFERS and the accumulate targets.
// Layer, g1 b0, dynamic offset at a 256 B stride (48 B): anchor vec3f @0, luminance @12 (the layer's weight in the
//   luminance target, 0 = none), background vec3f @16, sky @28, spread @32, filterGain @36, stretchSigma @40 and
//   fadeSigma @44 (the filter's pooled σ at level 0 and at the drawn level, over the spread; NaN = none).
// Vertex buffers: location 0 mesh offset float32x3, location 1 uv float32x2.
// AccumulateOut: members → the group target, rgba16float r Σn, g Σ1 (finite members), b Σsoftness, a Σ colour SNR
//   (each capped at ±CHROMA_SNR_CAP); luminance → the luminance target, rgba16float r g b the same sums times each
//   layer's luminance weight w, a Σ sat (sampleFinite's feathered core weight, every draw's). Every group pass sums
//   into the luminance target; resolve g0 b3 reads its rgb, output g0 b9 and chroma box-across g0 b2 its a.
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

struct VOut { @builtin(position) pos: vec4f, @location(0) uv: vec2f };

struct AccumulateOut { @location(0) members: vec4f, @location(1) luminance: vec4f };
