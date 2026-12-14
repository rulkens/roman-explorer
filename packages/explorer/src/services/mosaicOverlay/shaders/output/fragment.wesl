// The frame's last pass, over the resolve's display target onto the canvas: outputColour, the clip tint, premultiplied
// by the opacity. Its bindings are group 0 of gpu/passes/outputGroupLayout.ts, the table its doc comment holds and the
// count pass (histogram/compute.wesl) shares.
import package::lib::blur::BlurFrame;
import package::lib::display::Display;
import package::output::clip::{clipLevels, clipTint};
import package::output::colour::outputColour;
import package::output::io::FullscreenOut;

@group(0) @binding(0) var<uniform> display: Display;
// The main view's display target.
@group(0) @binding(1) var displayLinear: texture_2d<f32>;
// Local contrast's row and its down target, the base view's blurred log luma.
@group(0) @binding(2) var<uniform> contrast: BlurFrame;
@group(0) @binding(3) var baseLuma: texture_2d<f32>;
@group(0) @binding(4) var blurSampler: sampler;
@group(0) @binding(5) var<uniform> chroma: BlurFrame;
@group(0) @binding(6) var chromaBlur: texture_2d<f32>;
@group(0) @binding(7) var<uniform> fill: BlurFrame;
@group(0) @binding(8) var fillBlur: texture_2d<f32>;
// The main view's luminance target, read for its a: Σ sat.
@group(0) @binding(9) var luminance: texture_2d<f32>;

@fragment fn fs(in: FullscreenOut) -> @location(0) vec4f {
    let texel = textureLoad(displayLinear, vec2i(in.pos.xy), 0);
    if (texel.a <= 0.0) {
        return vec4f(0.0); // no data: Aladin shows through
    }
    let out = outputColour(
        in.pos.xy,
        texel,
        display,
        contrast,
        baseLuma,
        blurSampler,
        chroma,
        chromaBlur,
        fill,
        fillBlur,
        luminance,
    );
    // The tint and the opacity come after the colour the count pass counts, so neither moves the histogram (C3).
    let shown = clipTint(out, clipLevels(out), display.clipInspect);
    return vec4f(shown * display.opacity, display.opacity);
}
