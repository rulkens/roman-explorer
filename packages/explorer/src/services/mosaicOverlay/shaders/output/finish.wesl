// The tone and saturation steps on display-referred linear sRGB, in OKLab (Ottosson 2020). Identity uniforms
// (contrast 1, straight curve, saturation 1, vibrance 0) give back the input clipped to [0, 1], hue kept.
import package::lib::display::Display;

// OKLab L the tone step's contrast pivots about: mid-grey, so contrast never moves the middle.
const CONTRAST_PIVOT = 0.5;
// OKLab chroma at which vibrance stops lifting: just past sRGB's most saturated primary (blue, C 0.313).
const CHROMA_MAX = 0.33;

// Rows of Ottosson's M1 (linear sRGB -> LMS) and M2 (cube-rooted LMS -> Lab), and of their inverses; `v * M`
// dots v with each constructor argument, so these read as the published row-major matrices.
const OKLAB_M1 = mat3x3f(
    vec3f(0.4122214708, 0.5363325363, 0.0514459929),
    vec3f(0.2119034982, 0.6806995451, 0.1073969566),
    vec3f(0.0883024619, 0.2817188376, 0.6299787005),
);
const OKLAB_M2 = mat3x3f(
    vec3f(0.2104542553, 0.7936177850, -0.0040720468),
    vec3f(1.9779984951, -2.4285922050, 0.4505937099),
    vec3f(0.0259040371, 0.7827717662, -0.8086757660),
);
const OKLAB_M2_INV = mat3x3f(
    vec3f(1.0, 0.3963377774, 0.2158037573),
    vec3f(1.0, -0.1055613458, -0.0638541728),
    vec3f(1.0, -0.0894841775, -1.2914855480),
);
const OKLAB_M1_INV = mat3x3f(
    vec3f(4.0767416621, -3.3077115913, 0.2309699292),
    vec3f(-1.2684380046, 2.6097574011, -0.3413193965),
    vec3f(-0.0041960863, -0.7034186147, 1.7076147010),
);

// Scales colour back as a whole so its largest channel is at most 1, keeping hue: clamping each channel turns a bright
// star's colour into fringes of white and primaries.
fn fitUnit(colour: vec3f) -> vec3f {
    return colour / max(1.0, max(colour.r, max(colour.g, colour.b)));
}

// A power curve about the pivot: contrast above 1 steepens the middle, below 1 flattens it; 0 and 1 stay put.
fn contrastL(lightness: f32, contrast: f32) -> f32 {
    let pivot = CONTRAST_PIVOT;
    if (lightness < pivot) {
        return pivot * pow(lightness / pivot, contrast);
    }
    return 1.0 - (1.0 - pivot) * pow((1.0 - lightness) / (1.0 - pivot), contrast);
}

// The monotone cubic Hermite through the five knots at L = 0, 1/4, .., 1 with the CPU's Fritsch–Carlson slopes.
fn curveL(lightness: f32, display: Display) -> f32 {
    let curveY = display.curveY;
    let curveM = display.curveM;
    var knotL = array<f32, 5>(curveY.x, curveY.y, curveY.z, curveY.w, display.curveY4);
    var knotSlope = array<f32, 5>(curveM.x, curveM.y, curveM.z, curveM.w, display.curveM4);
    let position = lightness * 4.0;
    let segment = u32(clamp(floor(position), 0.0, 3.0));
    let along = position - f32(segment);
    let alongSq = along * along;
    let alongCube = alongSq * along;
    // Slopes are dL'/dL; a segment is 1/4 wide in L.
    return (2.0 * alongCube - 3.0 * alongSq + 1.0) * knotL[segment]
        + (alongCube - 2.0 * alongSq + along) * 0.25 * knotSlope[segment]
        + (-2.0 * alongCube + 3.0 * alongSq) * knotL[segment + 1u]
        + (alongCube - alongSq) * 0.25 * knotSlope[segment + 1u];
}

fn finish(rgb: vec3f, display: Display) -> vec3f {
    let lms = pow(fitUnit(max(rgb, vec3f(0.0))) * OKLAB_M1, vec3f(1.0 / 3.0));
    var lab = lms * OKLAB_M2;
    let lightness = clamp(lab.x, 0.0, 1.0);
    let toned = curveL(contrastL(lightness, display.toneContrast), display);
    // Lightness only: (a, b) follow L so the chroma-to-lightness ratio, the saturation, is kept.
    let chromaAxes = select(vec2f(0.0), lab.yz * toned / lightness, lightness > 0.0);
    let chroma = length(chromaAxes);
    let lifted = display.saturation * (1.0 + display.vibrance * (1.0 - min(chroma / CHROMA_MAX, 1.0)));
    lab = vec3f(toned, chromaAxes * lifted);
    let back = lab * OKLAB_M2_INV;
    return fitUnit(max((back * back * back) * OKLAB_M1_INV, vec3f(0.0)));
}
