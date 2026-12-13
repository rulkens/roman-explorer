import type { Vec3 } from '@roman-explorer/shared/@types/math/Vec3';

/**
 * A patch of sky as a GPU triangle mesh: a row-major lattice of unit vectors with their uv.
 * `offsets` are unit vector minus `anchor`, three floats per vertex, stored f32.
 * Subtracted in f64 first, so the GPU's error scales with the small offset.
 * `uv` is two floats per vertex; `indices` are two triangles per lattice quad.
 */
export type SkyMesh = {
    anchor: Vec3;
    offsets: Float32Array;
    uv: Float32Array;
    indices: Uint32Array;
};
