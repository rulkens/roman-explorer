import type { SkyPolygon } from './SkyPolygon';

/** What the sky widget reports; `skycell: null` means the pointer is over (or the click landed on) empty sky. */
export type SkyEvent =
    | { kind: 'hover'; skycell: string | null }
    | { kind: 'click'; skycell: string | null }
    | { kind: 'area'; polygon: SkyPolygon };
