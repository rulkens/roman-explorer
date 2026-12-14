// One colour group onto the frame's pair (blend one/one), after its accumulate pass. The group target holds the
// members' Σn, their count where the sample was finite and Σsoftness, so the stretch runs once on the members' mean:
// filters of one hue stretch as one, and a member without data never darkens its group. Its members' mean colour SNR
// goes to the weakest-SNR target, which keeps the minimum over groups (blend min).
import package::lib::display::Display;
import package::lib::pixel::groupContribution;
import package::mix::io::{CompositeOut, FullscreenOut, Group};

@group(0) @binding(0) var<uniform> display: Display;
@group(0) @binding(1) var members: texture_2d<f32>;
@group(1) @binding(0) var<uniform> record: Group;

@fragment fn fs(in: FullscreenOut) -> CompositeOut {
    let s = textureLoad(members, vec2i(in.pos.xy), 0);
    if (s.g <= 0.0) {
        discard;
    }
    let g = groupContribution(s.rgb, record.weight, display);
    return CompositeOut(g.sum, g.softness, s.a / s.g);
}
