import type { SkyPolygon } from '../sky/SkyPolygon';

/**
 * What the user picked on the sky: nothing, skycells by name, or a drawn area.
 * It names things that may not be resolvable yet (see `resolveSelection`).
 * `names` come from clicks on skycells; `polygon` from a drawn box.
 */
export type Selection =
    | { kind: 'none' }
    | { kind: 'skycells'; names: string[] }
    | { kind: 'area'; polygon: SkyPolygon };
