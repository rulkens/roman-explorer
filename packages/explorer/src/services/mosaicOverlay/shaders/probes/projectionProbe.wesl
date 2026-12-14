// Runs lib/projection.wesl's skyToClip on each corner in a compute pass, so the GPU's own f32 projection can be
// read back; the overlay's accumulate vertex stage makes the same call.
import package::lib::projection::{View, skyToClip};

// Mirrors gpuCheck.constants' PROBE_WORKGROUP, which projectionCheck dispatches by.
const PROBE_WORKGROUP = 64u;

struct Corner { anchor: vec3f, offset: vec3f };
@group(0) @binding(0) var<uniform> view: View;
@group(0) @binding(1) var<storage, read> corners: array<Corner>;
@group(0) @binding(2) var<storage, read_write> clip: array<vec2f>;

@compute @workgroup_size(PROBE_WORKGROUP) fn probe(@builtin(global_invocation_id) invocation: vec3u) {
    if (invocation.x >= arrayLength(&clip)) {
        return;
    }
    clip[invocation.x] = skyToClip(view, corners[invocation.x].anchor, corners[invocation.x].offset).xy;
}
