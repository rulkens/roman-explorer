// The tone and saturation steps on display-referred linear sRGB, in OKLab (Ottosson 2020). Identity uniforms
// (contrast 1, straight curve, saturation 1, vibrance 0) give back the input clipped to [0, 1], hue kept.
import package::lib::constants::{CHROMA_MAX, CONTRAST_PIVOT};
import package::lib::display::Display;

// Rows of Ottosson's M1 (linear sRGB -> LMS) and M2 (cube-rooted LMS -> Lab), and of their inverses; `v * M`
// dots v with each constructor argument, so these read as the published row-major matrices.
const M1 = mat3x3f(
    vec3f(0.4122214708, 0.5363325363, 0.0514459929),
    vec3f(0.2119034982, 0.6806995451, 0.1073969566),
    vec3f(0.0883024619, 0.2817188376, 0.6299787005),
);
const M2 = mat3x3f(
    vec3f(0.2104542553, 0.7936177850, -0.0040720468),
    vec3f(1.9779984951, -2.4285922050, 0.4505937099),
    vec3f(0.0259040371, 0.7827717662, -0.8086757660),
);
const M2_INV = mat3x3f(
    vec3f(1.0, 0.3963377774, 0.2158037573),
    vec3f(1.0, -0.1055613458, -0.0638541728),
    vec3f(1.0, -0.0894841775, -1.2914855480),
);
const M1_INV = mat3x3f(
    vec3f(4.0767416621, -3.3077115913, 0.2309699292),
    vec3f(-1.2684380046, 2.6097574011, -0.3413193965),
    vec3f(-0.0041960863, -0.7034186147, 1.7076147010),
);

// Scales c back as a whole so its largest channel is at most 1, keeping hue: clamping each channel turns a bright
// star's colour into fringes of white and primaries.
fn fitUnit(c: vec3f) -> vec3f {
    return c / max(1.0, max(c.r, max(c.g, c.b)));
}

// A power curve about the pivot: contrast k steepens (k > 1) or flattens the middle, 0 and 1 stay put.
fn contrastL(l: f32, k: f32) -> f32 {
    let p = CONTRAST_PIVOT;
    if (l < p) {
        return p * pow(l / p, k);
    }
    return 1.0 - (1.0 - p) * pow((1.0 - l) / (1.0 - p), k);
}

// The monotone cubic Hermite through the five knots at L = 0, 1/4, .., 1 with the CPU's Fritsch–Carlson slopes.
fn curveL(l: f32, d: Display) -> f32 {
    var ys = array<f32, 5>(d.curveY.x, d.curveY.y, d.curveY.z, d.curveY.w, d.curveY4);
    var ms = array<f32, 5>(d.curveM.x, d.curveM.y, d.curveM.z, d.curveM.w, d.curveM4);
    let x = l * 4.0;
    let k = u32(clamp(floor(x), 0.0, 3.0));
    let t = x - f32(k);
    let t2 = t * t;
    let t3 = t2 * t;
    // Slopes are dL'/dL; a segment is 1/4 wide in L.
    return (2.0 * t3 - 3.0 * t2 + 1.0) * ys[k] + (t3 - 2.0 * t2 + t) * 0.25 * ms[k]
        + (-2.0 * t3 + 3.0 * t2) * ys[k + 1u] + (t3 - t2) * 0.25 * ms[k + 1u];
}

fn finish(rgb: vec3f, d: Display) -> vec3f {
    let lms = pow(fitUnit(max(rgb, vec3f(0.0))) * M1, vec3f(1.0 / 3.0));
    var lab = lms * M2;
    let l = clamp(lab.x, 0.0, 1.0);
    let toned = curveL(contrastL(l, d.toneContrast), d);
    // Lightness only: (a, b) follow L so the chroma-to-lightness ratio, the saturation, is kept.
    let ab = select(vec2f(0.0), lab.yz * toned / l, l > 0.0);
    let c = length(ab);
    let lifted = d.saturation * (1.0 + d.vibrance * (1.0 - min(c / CHROMA_MAX, 1.0)));
    lab = vec3f(toned, ab * lifted);
    let back = lab * M2_INV;
    return fitUnit(max((back * back * back) * M1_INV, vec3f(0.0)));
}
