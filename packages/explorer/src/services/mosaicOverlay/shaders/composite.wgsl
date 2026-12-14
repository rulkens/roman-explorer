// One colour group onto the frame's pair (blend one/one), after its accumulate pass. The group target holds the
// members' Σn, their count where the sample was finite and Σsoftness, so the stretch runs once on the members' mean:
// filters of one hue stretch as one, and a member without data never darkens its group. Its members' mean colour SNR
// goes to the weakest-SNR target, which keeps the minimum over groups (blend min).
struct Group {
    weight: vec3f,
};
@group(0) @binding(0) var<uniform> display: Display;
@group(0) @binding(1) var members: texture_2d<f32>;
@group(1) @binding(0) var<uniform> record: Group;

struct FOut { @location(0) sum: vec4f, @location(1) softness: f32, @location(2) weakest: f32 };

@fragment fn fs_composite(@builtin(position) pos: vec4f) -> FOut {
    let s = textureLoad(members, vec2i(pos.xy), 0);
    if (s.g <= 0.0) {
        discard;
    }
    let g = groupContribution(s.rgb, record.weight, display);
    return FOut(g.sum, g.softness, s.a / s.g);
}
