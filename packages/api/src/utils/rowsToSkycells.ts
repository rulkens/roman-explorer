import type { Skycell } from '@roman-explorer/data/skycells/Skycell';
import type { CoaddRow } from '../@types/CoaddRow';
import type { ProgramRow } from '../@types/ProgramRow';
import type { SkycellRow } from '../@types/SkycellRow';

/** Folds the three table reads into the one `Skycell` shape the explorer uses; filters sorted by name. */
export function rowsToSkycells(
    cells: SkycellRow[],
    coadds: CoaddRow[],
    programs: ProgramRow[],
): Skycell[] {
    const byName = new Map<string, Skycell>();
    for (const row of cells) {
        byName.set(row.name, {
            name: row.name,
            corners: JSON.parse(row.corners),
            programs: [],
            filters: [],
        });
    }
    for (const c of coadds) {
        byName.get(c.skycell)?.filters.push({
            filter: c.filter,
            fileSetName: c.file_set_name,
            program: c.program,
            exposureTime: c.exposure_time,
            hasPreview: c.has_preview === 1,
        });
    }
    for (const p of programs) byName.get(p.skycell)?.programs.push({ id: p.id, title: p.title });
    const result = [...byName.values()];
    for (const cell of result) cell.filters.sort((a, b) => a.filter.localeCompare(b.filter));
    return result;
}
