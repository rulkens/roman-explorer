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
    let groupTexel = textureLoad(members, vec2i(in.pos.xy), 0);
    if (groupTexel.g <= 0.0) {
        discard;
    }
    let contribution = groupContribution(groupTexel.rgb, record.weight, display);
    return CompositeOut(contribution.sum, contribution.softness, groupTexel.a / groupTexel.g);
}
