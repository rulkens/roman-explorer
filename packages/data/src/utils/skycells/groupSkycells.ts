import type { InventoryRow } from '../../@types/skycells/InventoryRow';
import type { Region } from '../../@types/skycells/Region';
import type { Skycell } from '../../@types/skycells/Skycell';
import type { VisitOrder } from '../../@types/skycells/VisitOrder';
import { parseFileSetName } from './parseFileSetName';
import { L3_PRODUCT_LEVEL, VISIT_RULES } from '../../skycells.constants';
import { parseSRegion } from './parseSRegion';
import { regionOf } from './regionOf';
import type { GroupedSkycells } from '../../@types/skycells/GroupedSkycells';

/**
 * Groups L3 coadd rows into skycells: one coadd per filter, the first of its visits as ranked by the
 * `VISIT_RULES` entry its region names (the longest exposure outside every region), corners from the
 * first row with a parsable region. `dropped` counts the rows that lost their coadd to an unparsable region.
 * `previewed` holds the file set names whose L3 the level store holds; only the picked visit's counts.
 */
export function groupSkycells(
    rows: InventoryRow[],
    regions: Region[],
    previewed: ReadonlySet<string>,
): GroupedSkycells {
    const byName = new Map<string, Skycell>();
    const orders = new Map<string, VisitOrder>(); // skycell name -> its region's rule
    const visits = new Map<string, Map<string, InventoryRow[]>>(); // skycell name -> filter -> its rows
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
            orders.set(name, VISIT_RULES[regionOf(corners, regions)?.visit ?? 'longestExposure']);
            visits.set(name, new Map());
        }
        if (!cell.programs.some((p) => p.id === row.program)) {
            cell.programs.push({ id: row.program, title: row.program_title });
        }
        const byFilter = visits.get(name)!;
        const held = byFilter.get(filter);
        if (held) held.push(row);
        else byFilter.set(filter, [row]);
    }
    const cells = [...byName.values()];
    for (const cell of cells) {
        const order = orders.get(cell.name)!;
        cell.filters = [...visits.get(cell.name)!]
            .map(([filter, rows]) => [filter, rows.sort(order)[0]] as const)
            .map(([filter, row]) => ({
                filter,
                fileSetName: row.fileSetName,
                program: row.program,
                exposureTime: row.exposure_time,
                hasPreview: previewed.has(row.fileSetName),
            }))
            .sort((a, b) => a.filter.localeCompare(b.filter));
    }
    return { skycells: cells.sort((a, b) => a.name.localeCompare(b.name)), dropped };
}
