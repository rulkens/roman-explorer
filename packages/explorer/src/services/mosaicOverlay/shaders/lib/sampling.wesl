import package::lib::constants::{MASK_SATURATED, SAT_FEATHER_PX, SAT_FULL_PX};

// NaN is no data, +Infinity saturated (packages/data saturatedPixels). Compared by bits: a fast-math compiler
// may fold `x != x` to false and assume no infinities.
fn isFiniteValue(x: f32) -> bool {
    return (bitcast<u32>(x) & 0x7f800000u) != 0x7f800000u;
}

fn isSaturated(x: f32) -> bool {
    return bitcast<u32>(x) == 0x7f800000u;
}

// Bilinear by hand (chunks bind unfilterable) over the four taps around uv, NaN taps skipped and the rest
// renormalised, so no-data never bleeds into its neighbours; a saturated tap reads as `saturated` before the
// mix, so Infinity never reaches it. uv spans the interior: texel i's centre sits at i + 0.5 in texture space,
// hence the -0.5. `mask` is laid out like `tex`. Returns (value, data tap weight, sat): .y = 0, no tap with data.
// sat (spec C14) is 1 within SAT_FULL_PX of a tap that is +Infinity or carries MASK_SATURATED (a filled core holds a
// finite value), falling smoothly to 0 at SAT_FEATHER_PX (data px), so a core's edge is feathered, not stepped. The
// 3 × 3 taps about round(p) hold every tap nearer than 1.5 px, SAT_FEATHER_PX = GUTTER_PX + 0.5 at GUTTER_PX 1, so
// every tap that reaches a sample sits in its chunk's gutter at worst: both chunks at a seam see the same sat.
fn sampleFinite(tex: texture_2d<f32>, mask: texture_2d<u32>, uv: vec2f, gutter: i32, saturated: f32) -> vec3f {
    let dims = vec2i(textureDimensions(tex));
    let p = uv * vec2f(dims - 2 * gutter) + f32(gutter) - 0.5;
    let base = floor(p);
    let f = p - base;
    var sum = 0.0;
    var total = 0.0;
    var nearest = SAT_FEATHER_PX;
    for (var k = 0; k < 9; k++) {
        let at = vec2i(round(p)) + vec2i(k % 3, k / 3) - 1;
        if (any(at < vec2i(0)) || any(at >= dims)) {
            continue;
        }
        let raw = textureLoad(tex, at, 0).r;
        if (isSaturated(raw) || (textureLoad(mask, at, 0).r & MASK_SATURATED) != 0u) {
            nearest = min(nearest, distance(p, vec2f(at)));
        }
        // The bilinear taps are base and base + 1, both inside the 3 × 3.
        let o = at - vec2i(base);
        if (any(o < vec2i(0)) || any(o > vec2i(1))) {
            continue;
        }
        let v = select(raw, saturated, isSaturated(raw));
        let w = select(1.0 - f.x, f.x, o.x == 1) * select(1.0 - f.y, f.y, o.y == 1);
        if (isFiniteValue(v)) {
            sum += w * v;
            total += w;
        }
    }
    if (total <= 0.0) {
        return vec3f(0.0);
    }
    return vec3f(sum / total, total, 1.0 - smoothstep(SAT_FULL_PX, SAT_FEATHER_PX, nearest));
}
