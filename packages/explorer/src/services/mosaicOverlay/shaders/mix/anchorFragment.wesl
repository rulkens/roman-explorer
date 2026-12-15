// The anchor pass (2×1, only with balance): the sky anchor at x = 0 and the white at x = 1, through the functions the
// main view's passes call, so both anchors land where a pixel of those values would. No filter gain, background or
// fade: anchors must be the same for every tile and level. Exposure scales them as it scales every filter, or the
// balanced sky takes a cast off 0 stops. Writes display-linear rgb (resolveColour) for the resolve.
import package::lib::display::Display;
import package::lib::pixel::{groupContribution, memberSample, normalisedSample, resolveColour};
import package::mix::io::{Anchor, FullscreenOut};

@group(0) @binding(0) var<uniform> display: Display;
@group(0) @binding(1) var<storage, read> anchors: array<Anchor>;

// What accumulate writes for one sample: n, 1, its softness. The white anchor is the high percentile, low + spread.
fn anchorSample(anchor: Anchor, white: bool) -> vec3f {
    let value = select(anchor.sky, anchor.low + anchor.spread, white);
    let normalised = normalisedSample(value, anchor.low, anchor.spread, exp2(display.exposure));
    return memberSample(normalised, anchor.stretchSigma, display);
}

@fragment fn fs(in: FullscreenOut) -> @location(0) vec4f {
    let white = in.pos.x > 1.0;
    let count = arrayLength(&anchors);
    var sum = vec4f(0.0);
    var softSum = 0.0;
    var lum = vec4f(0.0);
    for (var current = 0u; current < count; current++) {
        let anchor = anchors[current];
        lum += vec4f(anchor.luminance * anchorSample(anchor, white), 0.0);
        // A group's first record sums its members, as the group target does; the later ones are counted there.
        var first = true;
        for (var earlier = 0u; earlier < current; earlier++) {
            first = first && anchors[earlier].group != anchor.group;
        }
        if (!first) {
            continue;
        }
        var members = vec3f(0.0);
        for (var member = current; member < count; member++) {
            if (anchors[member].group == anchor.group) {
                members += anchorSample(anchors[member], white);
            }
        }
        let contribution = groupContribution(members, anchor.weight, display);
        sum += contribution.sum;
        softSum += contribution.softness;
    }
    if (sum.a <= 0.0) {
        return vec4f(0.0); // no colour group: anchors equal, so the resolve leaves every channel as it is
    }
    return vec4f(resolveColour(sum, softSum, lum, display), 1.0);
}
