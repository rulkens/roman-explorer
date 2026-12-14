import type { InventoryRow } from '../../@types/skycells/InventoryRow';
import type { Skycell } from '../../@types/skycells/Skycell';
import { parseFileSetName } from './parseFileSetName';
import { L3_PRODUCT_LEVEL, VISIT_RULES } from '../../skycells.constants';
import { parseSRegion } from './parseSRegion';
import type { GroupedSkycells } from '../../@types/skycells/GroupedSkycells';

/**
 * Groups L3 coadd rows into skycells: best coadd per filter (see `VISIT_RULES`), corners from the
 * first row with a parsable region. `dropped` counts the rows that lost their coadd to an unparsable region.
 */
export function groupSkycells(rows: InventoryRow[]): GroupedSkycells {
    const byName = new Map<string, Skycell>();
    const best = new Map<string, Map<string, InventoryRow>>(); // skycell name -> filter -> winning row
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
            best.set(name, new Map());
        }
        if (!cell.programs.some((p) => p.id === row.program)) {
            cell.programs.push({ id: row.program, title: row.program_title });
        }
        const winners = best.get(name)!;
        const held = winners.get(filter);
        if (!held || VISIT_RULES.longestExposure(row, held)) winners.set(filter, row);
    }
    const cells = [...byName.values()];
    for (const cell of cells) {
        cell.filters = [...best.get(cell.name)!]
            .map(([filter, row]) => ({
                filter,
                fileSetName: row.fileSetName,
                program: row.program,
                exposureTime: row.exposure_time,
            }))
            .sort((a, b) => a.filter.localeCompare(b.filter));
    }
    return { skycells: cells.sort((a, b) => a.name.localeCompare(b.name)), dropped };
}
