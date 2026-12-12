import type { FilterId } from '@roman-explorer/shared/@types/filters/FilterId';
import type { Vec3 } from '@roman-explorer/shared/@types/math/Vec3';

/** What one draw's uniform record needs: `anchor` in view space (m · mesh anchor, f64); `fileSetName` null = a preview. */
export type OverlayDraw = { anchor: Vec3; filter: FilterId; fileSetName: string | null };
