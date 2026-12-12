import type { SkyPolygon } from './SkyPolygon';
import type { SkyView } from './SkyView';

/** What the sky widget reports; `skycell: null` means the pointer is over (or the click landed on) empty sky. `additive` is Shift held on the click. */
export type SkyEvent =
    | { kind: 'hover'; skycell: string | null }
    | { kind: 'click'; skycell: string | null; additive: boolean }
    | { kind: 'area'; polygon: SkyPolygon }
    /** The live view, degrees; `radius` is half the view diagonal. Never stored: sagas read it as it passes. */
    | ({ kind: 'view' } & SkyView);
