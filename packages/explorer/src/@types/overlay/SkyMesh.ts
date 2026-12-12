import type { Vec3 } from '@roman-explorer/shared/@types/math/Vec3';

/** `offsets` are unit vector minus `anchor`, subtracted in f64 and stored f32, so the GPU's error scales with the small offset. */
export type SkyMesh = {
    anchor: Vec3;
    offsets: Float32Array;
    uv: Float32Array;
    indices: Uint32Array;
};
