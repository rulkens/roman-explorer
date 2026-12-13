// One colour group onto the frame's pair (blend one/one), after its accumulate pass. The group target holds the
// members' Σn, their count where the sample was finite and Σsoftness, so the stretch runs once on the members' mean:
// filters of one hue stretch as one, and a member without data never darkens its group.
struct Group {
    weight: vec3f,
};
@group(0) @binding(0) var<uniform> display: Display;
@group(0) @binding(1) var members: texture_2d<f32>;
@group(1) @binding(0) var<uniform> record: Group;

struct FOut { @location(0) sum: vec4f, @location(1) softness: f32 };

@fragment fn fs_composite(@builtin(position) pos: vec4f) -> FOut {
    let s = textureLoad(members, vec2i(pos.xy), 0);
    if (s.g <= 0.0) {
        discard;
    }
    let n = s.r / s.g;
    let soft = s.b / s.g;
    // add and screen stretch each group here; lupton the summed intensity in the resolve.
    let v = select(stretch(n, display, soft), n, display.combine == COMBINE_LUPTON);
    var rgb = record.weight * v;
    if (display.combine == COMBINE_SCREEN) {
        // Screen 1 − Π(1 − x) as a sum of −ln(1 − x): the blend stays one/one, and the resolve divides by the
        // coverage before 1 − exp(−Σ), so a group with no data never darkens the rest. SCREEN_MAX is prepended.
        rgb = -log(1.0 - min(rgb, vec3f(SCREEN_MAX)));
    }
    let w = (record.weight.x + record.weight.y + record.weight.z) / 3.0;
    return FOut(vec4f(rgb, w), soft * w);
}
