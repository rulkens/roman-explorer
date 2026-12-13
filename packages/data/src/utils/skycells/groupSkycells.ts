import type { InventoryRow } from '../../@types/skycells/InventoryRow';
import type { SkycellFilter } from '../../@types/skycells/SkycellFilter';
import type { Skycell } from '../../@types/skycells/Skycell';
import { parseFileSetName } from './parseFileSetName';
import { L3_PRODUCT_LEVEL } from '../../skycells.constants';
import { parseSRegion } from './parseSRegion';
import type { GroupedSkycells } from '../../@types/skycells/GroupedSkycells';

/** Longest exposure wins; ties go to the higher program, then the higher fileSetName, so rebuilds are deterministic. */
function beats(a: SkycellFilter, b: SkycellFilter): boolean {
    return (
        (a.exposureTime - b.exposureTime ||
            a.program - b.program ||
            (a.fileSetName > b.fileSetName ? 1 : a.fileSetName < b.fileSetName ? -1 : 0)) > 0
    );
}

/**
 * Groups L3 coadd rows into skycells: best coadd per filter (see `beats`), corners from the first
 * row with a parsable region. `dropped` counts the rows that lost their coadd to an unparsable region.
 */
export function groupSkycells(rows: InventoryRow[]): GroupedSkycells {
    const byName = new Map<string, Skycell>();
    let dropped = 0;
    for (const row of rows) {
        if (row.productLevel !== L3_PRODUCT_LEVEL) continue;
        const { skycell: name, filter } = parseFileSetName(row.fileSetName);
        let cell = byName.get(name);
        if (!cell) {
            const corners = parseSRegion(row.s_region);
            if (!corners) {
                dropped++;
                continue;
            }
            cell = { name, corners, programs: [], filters: [] };
            byName.set(name, cell);
        }
        if (!cell.programs.some((p) => p.id === row.program)) {
            cell.programs.push({ id: row.program, title: row.program_title });
        }
        const entry = {
            filter,
            fileSetName: row.fileSetName,
            program: row.program,
            exposureTime: row.exposure_time,
        };
        const index = cell.filters.findIndex((f) => f.filter === filter);
        if (index === -1) cell.filters.push(entry);
        else if (beats(entry, cell.filters[index])) cell.filters[index] = entry;
    }
    const cells = [...byName.values()];
    for (const cell of cells) cell.filters.sort((a, b) => a.filter.localeCompare(b.filter));
    return { skycells: cells.sort((a, b) => a.name.localeCompare(b.name)), dropped };
}
