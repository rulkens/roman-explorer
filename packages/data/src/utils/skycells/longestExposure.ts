import type { InventoryRow } from '../../@types/skycells/InventoryRow';

/** Longest exposure wins; ties go to the higher program, then the higher fileSetName, so rebuilds are deterministic. */
export function longestExposure(a: InventoryRow, b: InventoryRow): boolean {
    return (
        (a.exposure_time - b.exposure_time ||
            a.program - b.program ||
            (a.fileSetName > b.fileSetName ? 1 : a.fileSetName < b.fileSetName ? -1 : 0)) > 0
    );
}
