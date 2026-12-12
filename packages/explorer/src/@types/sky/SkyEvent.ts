import type { SkyPolygon } from './SkyPolygon';
import type { SkyView } from './SkyView';

/** What the sky widget reports; `skycell: null` means the pointer is over (or the click landed on) empty sky. */
export type SkyEvent =
    | { kind: 'hover'; skycell: string | null }
    | { kind: 'click'; skycell: string | null }
    | { kind: 'area'; polygon: SkyPolygon }
    /** The live view, degrees; `radius` is half the view diagonal. Never stored: sagas read it as it passes. */
    | ({ kind: 'view' } & SkyView);
