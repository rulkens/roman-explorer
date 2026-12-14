import type { Program } from '../../@types/programs/Program';
import type { InventoryRow } from '../../@types/skycells/InventoryRow';
import { L3_PRODUCT_LEVEL } from '../../skycells.constants';
import { groupSkycells } from '../skycells/groupSkycells';
import { buildField } from './buildField';
import { groupFields } from './groupFields';
import { programTitle } from './programTitle';
import {
    AREA_DECIMALS,
    CATEGORY_SEPARATOR,
    DATE_LENGTH,
    EXPOSURE_FIELD,
    FIELD_LINK_DEG,
    VISIT_FIELD,
} from './programs.constants';

/**
 * One program's record from all its inventory rows. Visits and exposures count L1/L2 file sets
 * (an exposure repeats once per detector); fields come from its L3 coadds, the longest exposure per filter.
 */
export function buildProgram(id: number, rows: readonly InventoryRow[]): Program {
    const visits = new Set<string>();
    const exposures = new Set<string>();
    for (const row of rows) {
        if (row.productLevel === L3_PRODUCT_LEVEL) continue;
        const parts = row.fileSetName.split('_');
        visits.add(parts[VISIT_FIELD]);
        exposures.add(`${parts[VISIT_FIELD]}_${parts[EXPOSURE_FIELD]}`);
    }
    const dates = rows
        .map((row) => row.exposure_start_time?.slice(0, DATE_LENGTH))
        .filter((date): date is string => Boolean(date))
        .sort();
    const elements = new Set(rows.map((row) => row.optical_element).filter(Boolean));
    const crawled = rows.find((row) => row.program_category);
    // No regions: a field's thumbnail is the longest exposure, whatever the seed's visit rules pick.
    const { skycells } = groupSkycells([...rows], [], new Set());
    const fields = groupFields(skycells, FIELD_LINK_DEG).map(buildField);
    const area = fields.reduce((sum, field) => sum + field.areaDeg2, 0);
    return {
        id,
        ...programTitle([...new Set(rows.map((row) => row.program_title))]),
        pi: rows.find((row) => row.investigator_name)?.investigator_name ?? null,
        category: crawled
            ? [crawled.program_category, crawled.program_subcategory]
                  .filter(Boolean)
                  .join(CATEGORY_SEPARATOR)
            : null,
        elements: [...elements].sort(),
        firstDate: dates[0] ?? '',
        lastDate: dates.at(-1) ?? '',
        visits: visits.size,
        exposures: exposures.size,
        skycells: fields.reduce((sum, field) => sum + field.skycells, 0),
        areaDeg2: Number(area.toFixed(AREA_DECIMALS)),
        fields,
    };
}
