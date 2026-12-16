import package::lib::constants::{MASK_SATURATED, SAT_FEATHER_PX, SAT_FULL_PX};

// NaN is no data, +Infinity saturated (packages/data saturatedPixels). Compared by bits: a fast-math compiler
// may fold `x != x` to false and assume no infinities.
fn isFiniteValue(value: f32) -> bool {
    return (bitcast<u32>(value) & 0x7f800000u) != 0x7f800000u;
}

fn isSaturated(value: f32) -> bool {
    return bitcast<u32>(value) == 0x7f800000u;
}

// Bilinear by hand (chunks bind unfilterable) over the four taps around uv, NaN taps skipped and the rest
// renormalised, so no-data never bleeds into its neighbours; a saturated tap reads as `saturated` before the
// mix, so Infinity never reaches it. uv spans the interior: texel i's centre sits at i + 0.5 in texture space,
// hence the -0.5. `mask` is laid out like `tex`. Returns (value, data tap weight, sat): .y = 0, no tap with data.
// sat (spec C14) is 1 within SAT_FULL_PX of a tap that is +Infinity or carries MASK_SATURATED (a filled core holds a
// finite value), falling smoothly to 0 at SAT_FEATHER_PX (data px), so a core's edge is feathered, not stepped. The
// 3 × 3 taps about round(texelPos) hold every tap nearer than 1.5 px, SAT_FEATHER_PX = GUTTER_PX + 0.5 at GUTTER_PX 1,
// so every tap that reaches a sample sits in its chunk's gutter at worst: both chunks at a seam see the same sat.
fn sampleFinite(tex: texture_2d<f32>, mask: texture_2d<u32>, uv: vec2f, gutter: i32, saturated: f32) -> vec3f {
    let dims = vec2i(textureDimensions(tex));
    let texelPos = uv * vec2f(dims - 2 * gutter) + f32(gutter) - 0.5;
    let base = floor(texelPos);
    let fraction = texelPos - base;
    var sum = 0.0;
    var total = 0.0;
    var nearest = SAT_FEATHER_PX;
    for (var tap = 0; tap < 9; tap++) {
        let texel = vec2i(round(texelPos)) + vec2i(tap % 3, tap / 3) - 1;
        if (any(texel < vec2i(0)) || any(texel >= dims)) {
            continue;
        }
        let raw = textureLoad(tex, texel, 0).r;
        if (isSaturated(raw) || (textureLoad(mask, texel, 0).r & MASK_SATURATED) != 0u) {
            nearest = min(nearest, distance(texelPos, vec2f(texel)));
        }
        // The bilinear taps are base and base + 1, both inside the 3 × 3.
        let corner = texel - vec2i(base);
        if (any(corner < vec2i(0)) || any(corner > vec2i(1))) {
            continue;
        }
        let value = select(raw, saturated, isSaturated(raw));
        let weight = select(1.0 - fraction.x, fraction.x, corner.x == 1)
            * select(1.0 - fraction.y, fraction.y, corner.y == 1);
        if (isFiniteValue(value)) {
            sum += weight * value;
            total += weight;
        }
    }
    if (total <= 0.0) {
        return vec3f(0.0);
    }
    return vec3f(sum / total, total, 1.0 - smoothstep(SAT_FULL_PX, SAT_FEATHER_PX, nearest));
}
