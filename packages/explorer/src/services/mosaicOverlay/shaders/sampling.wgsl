// NaN is no data, +Infinity saturated (packages/data saturatedPixels). Compared by bits: a fast-math compiler
// may fold `x != x` to false and assume no infinities.
fn isFiniteValue(x: f32) -> bool {
    return (bitcast<u32>(x) & 0x7f800000u) != 0x7f800000u;
}

fn isSaturated(x: f32) -> bool {
    return bitcast<u32>(x) == 0x7f800000u;
}

// Bilinear by hand (chunks and previews bind unfilterable) over the four taps around uv, NaN taps skipped and the rest
// renormalised, so no-data never bleeds into its neighbours; a saturated tap reads as `saturated` before the
// mix, so Infinity never reaches it. uv spans the interior: texel i's centre sits at i + 0.5 in texture space,
// hence the -0.5. Returns (value, data tap weight); .y = 0: no tap with data.
fn sampleFinite(tex: texture_2d<f32>, uv: vec2f, gutter: i32, saturated: f32) -> vec2f {
    let dims = vec2i(textureDimensions(tex));
    let p = uv * vec2f(dims - 2 * gutter) + f32(gutter) - 0.5;
    let base = floor(p);
    let f = p - base;
    var sum = 0.0;
    var total = 0.0;
    for (var k = 0; k < 4; k++) {
        let o = vec2i(k & 1, k >> 1);
        let raw = textureLoad(tex, clamp(vec2i(base) + o, vec2i(0), dims - 1), 0).r;
        let v = select(raw, saturated, isSaturated(raw));
        let w = select(1.0 - f.x, f.x, o.x == 1) * select(1.0 - f.y, f.y, o.y == 1);
        if (isFiniteValue(v)) {
            sum += w * v;
            total += w;
        }
    }
    if (total <= 0.0) {
        return vec2f(0.0);
    }
    return vec2f(sum / total, total);
}
