/**
 * Byte-layout contract: the WGSL of the overlay's two passes and the uniforms `packView`/`packDisplay` must write.
 * View, accumulate g0 b0 (64 B): m mat3x3f @0 (three columns, each padded to 16 B), p vec4f @48.
 * Display, accumulate g0 b1 = resolve g0 b0 (48 B): curve u32 @0 (0 asinh, 1 linear, 2 log), combine u32 @4 (0 lupton,
 *   1 add), colormap u32 @8 (0 none, 1 afmhot, 2 grey), black @12, white @16, softness @20, gain @24, opacity @28,
 *   soften u32 @32 (0 fixed, 1 noise), noiseSigmas @36, fade u32 @40 (0 off, 1 on), fadeK @44.
 * Layer, accumulate g1 b0, dynamic offset at a 256 B stride (64 B): anchor vec3f @0, tileOffset @12, weight vec3f @16,
 *   sky @28, spread @32, filterGain @36, preview @40 (1: no gutter), stretchSigma @44 and fadeSigma @48 (the filter's
 *   pooled σ at level 0 and at the drawn level, over the spread; NaN = none), padded to 64 B.
 * Accumulate g1 b1: the r32float values, 'unfilterable-float'.
 * Targets: @location(0) rgba16float, @location(1) r16float Σ softness · mean(weight). Resolve g0 b1, g0 b2: those two.
 * Vertex buffers: location 0 mesh offset float32x3, location 1 uv float32x2. `?raw`, not WESL: the same flat string with no plugin or dependency.
 */
import { GUTTER_PX } from '@roman-explorer/data/utils/levels/levels.constants';
import accumulate from './accumulate.wgsl?raw';
import display from './display.wgsl?raw';
import projection from './projection.wgsl?raw';
import resolve from './resolve.wgsl?raw';
import sampling from './sampling.wgsl?raw';

export const ACCUMULATE_WGSL = [
    projection,
    sampling,
    display,
    `const CHUNK_GUTTER = ${GUTTER_PX}i;`,
    accumulate,
].join('\n');
export const RESOLVE_WGSL = [display, resolve].join('\n');
