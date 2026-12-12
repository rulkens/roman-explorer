import type { SkyPolygon } from './SkyPolygon';
import type { SkyView } from './SkyView';

/** What the sky widget reports; `skycell: null` means the pointer is over (or the click landed on) empty sky. `additive` is Shift held on the click. */
export type SkyEvent =
    | { kind: 'hover'; skycell: string | null }
    | { kind: 'click'; skycell: string | null; additive: boolean }
    | { kind: 'area'; polygon: SkyPolygon }
    /** Never stored: sagas read the view as it passes. */
    | ({ kind: 'view' } & SkyView);
