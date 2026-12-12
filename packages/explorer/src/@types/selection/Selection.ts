import type { SkyPolygon } from '../sky/SkyPolygon';

/** What the user picked on the sky; names things that may not be resolvable yet (see `resolveSelection`). */
export type Selection =
    | { kind: 'none' }
    | { kind: 'skycells'; names: string[] }
    | { kind: 'area'; polygon: SkyPolygon };
