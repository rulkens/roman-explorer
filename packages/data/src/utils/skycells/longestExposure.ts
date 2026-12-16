import type { InventoryRow } from '../../@types/skycells/InventoryRow';

/** Longest exposure first; ties go to the higher program, then the higher fileSetName, so rebuilds are deterministic. */
export function longestExposure(a: InventoryRow, b: InventoryRow): number {
    return (
        b.exposure_time - a.exposure_time ||
        b.program - a.program ||
        (b.fileSetName > a.fileSetName ? 1 : b.fileSetName < a.fileSetName ? -1 : 0)
    );
}
