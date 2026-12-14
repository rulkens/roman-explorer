import { readFile } from 'node:fs/promises';
import type { VisitPlan } from '../../@types/skycells/visits/VisitPlan';
import { REGIONS } from '../../buildIndex.constants';
import { readInventory } from '../../readInventory';
import { groupSkycells } from '../../utils/skycells/groupSkycells';
import { parseRegions } from '../../utils/skycells/parseRegions';

/** Reads `regions.json` (REGIONS) and the inventory at `inventory`, and groups them (`groupSkycells`). */
export async function readVisitPlan(
    inventory: URL,
    previewed: ReadonlySet<string>,
): Promise<VisitPlan> {
    const regions = parseRegions(JSON.parse(await readFile(REGIONS, 'utf8')));
    const { rows, skipped } = await readInventory(inventory);
    return { ...groupSkycells(rows, regions, previewed), regions, skipped };
}
