import type { InventoryRow } from '../../@types/skycells/InventoryRow';
import type { Region } from '../../@types/skycells/Region';
import type { Skycell } from '../../@types/skycells/Skycell';
import type { VisitRule } from '../../@types/skycells/visits/VisitRule';
import type { CoaddRef } from '../../@types/levels/CoaddRef';
import { parseFileSetName } from './parseFileSetName';
import { DEFAULT_VISIT_RULE, L3_PRODUCT_LEVEL, VISIT_RULES } from '../../skycells.constants';
import { parseSRegion } from './parseSRegion';
import { regionOf } from './regionOf';
import type { GroupedSkycells } from '../../@types/skycells/GroupedSkycells';

/**
 * Groups L3 coadd rows into skycells: one coadd per filter, the first of its visits as ranked by the
 * `VISIT_RULES` entry its region names (`deepest` outside every region), corners from the first row with a
 * parsable region. `visits` lists each pair's visits to build from: all of them when the rule stacks, else
 * the first. `dropped` counts the rows that lost their coadd to an unparsable region.
 * `previewed` holds the file set names whose L3 the level store holds; only the picked visit's counts.
 */
export function groupSkycells(
    rows: InventoryRow[],
    regions: Region[],
    previewed: ReadonlySet<string>,
): GroupedSkycells {
    const byName = new Map<string, Skycell>();
    const rules = new Map<string, VisitRule>(); // skycell name -> its region's rule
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
            rules.set(name, VISIT_RULES[regionOf(corners, regions)?.visit ?? DEFAULT_VISIT_RULE]);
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
    const planned = new Map<string, CoaddRef[]>();
    for (const cell of cells) {
        const { order, stacks } = rules.get(cell.name)!;
        cell.filters = [...visits.get(cell.name)!]
            .map(([filter, rows]) => {
                const [first, ...rest] = rows.sort(order);
                const stacked = stacks ? [first, ...rest] : [first];
                planned.set(
                    first.fileSetName,
                    stacked.map(({ program, fileSetName }) => ({ program, fileSetName })),
                );
                return {
                    filter,
                    fileSetName: first.fileSetName,
                    program: first.program,
                    exposureTime: first.exposure_time,
                    hasPreview: previewed.has(first.fileSetName),
                };
            })
            .sort((a, b) => a.filter.localeCompare(b.filter));
    }
    return {
        skycells: cells.sort((a, b) => a.name.localeCompare(b.name)),
        dropped,
        visits: planned,
    };
}
