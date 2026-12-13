// The anchor pass (2×1, only with balance): the sky anchor at x = 0 and the white at x = 1, through the functions the
// main view's passes call, so both anchors land where a pixel of those values would. Gain 1, no tile offset, no fade:
// anchors must be the same for every tile and level. Writes display-linear rgb (resolveColour) for the resolve.
struct Anchor {
    weight: vec3f,
    group: i32, // LUMINANCE_GROUP_CODE for the luminance filter (prepended by overlayShaders.constants)
    sky: f32,
    low: f32,
    spread: f32,
    stretchSigma: f32,
};
@group(0) @binding(0) var<uniform> display: Display;
@group(0) @binding(1) var<storage, read> anchors: array<Anchor>;

// What accumulate writes for one sample: n, 1, its softness. The white anchor is the high percentile, low + spread.
fn anchorSample(a: Anchor, white: bool) -> vec3f {
    let v = select(a.sky, a.low + a.spread, white);
    return vec3f(normalisedSample(v, a.low, a.spread, 1.0), 1.0, sampleSoftness(a.stretchSigma, display));
}

@fragment fn fs_anchor(@builtin(position) pos: vec4f) -> @location(0) vec4f {
    let white = pos.x > 1.0;
    let count = arrayLength(&anchors);
    var sum = vec4f(0.0);
    var softSum = 0.0;
    var lum = vec4f(0.0);
    for (var i = 0u; i < count; i++) {
        let a = anchors[i];
        if (a.group == LUMINANCE_GROUP_CODE) {
            lum += vec4f(anchorSample(a, white), 0.0);
            continue;
        }
        // A group's first record sums its members, as the group target does; the later ones are counted there.
        var first = true;
        for (var j = 0u; j < i; j++) {
            first = first && anchors[j].group != a.group;
        }
        if (!first) {
            continue;
        }
        var members = vec3f(0.0);
        for (var j = i; j < count; j++) {
            if (anchors[j].group == a.group) {
                members += anchorSample(anchors[j], white);
            }
        }
        let g = groupContribution(members.x / members.y, members.z / members.y, a.weight, display);
        sum += g.sum;
        softSum += g.softness;
    }
    if (sum.a <= 0.0) {
        return vec4f(0.0); // no colour group: anchors equal, so the resolve leaves every channel as it is
    }
    return vec4f(resolveColour(sum, softSum, lum, display), 1.0);
}
