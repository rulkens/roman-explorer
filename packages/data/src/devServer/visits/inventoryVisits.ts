import { access } from 'node:fs/promises';
import { dirname, join } from 'node:path';
import { pathToFileURL } from 'node:url';
import type { CoaddRef } from '../../@types/levels/CoaddRef';
import { gitCommonDir } from '../levels/cache/gitCommonDir';
import { INVENTORY_FILE } from '../levels/levels.constants';
import { readVisitPlan } from './readVisitPlan';

/** The main checkout's inventory, grouped by the visit rule as `build-previews` does; the dev server's plan. */
export async function inventoryVisits(): Promise<ReadonlyMap<string, CoaddRef[]>> {
    const inventory = join(dirname(gitCommonDir()), INVENTORY_FILE);
    await access(inventory).catch(() => Promise.reject(new Error(`levels: no ${INVENTORY_FILE}`)));
    return (await readVisitPlan(pathToFileURL(inventory), new Set())).visits;
}
