import { expect, test, vi } from 'vitest';
import type { CoaddRef } from '../../src/@types/levels/CoaddRef';
import { createVisitPlanner } from '../../src/devServer/visits/createVisitPlanner';
import { coadd } from './helpers/syntheticCoadd';

test('a failed plan read is retried by the next build', async () => {
    const plan: ReadonlyMap<string, CoaddRef[]> = new Map([[coadd.fileSetName, [coadd]]]);
    const planVisits = vi
        .fn<() => Promise<ReadonlyMap<string, CoaddRef[]>>>()
        .mockRejectedValueOnce(new Error('no inventory'))
        .mockResolvedValue(plan);
    const plannedVisits = createVisitPlanner(planVisits);

    await expect(plannedVisits(coadd.fileSetName)).rejects.toThrow('no inventory');
    await expect(plannedVisits(coadd.fileSetName)).resolves.toEqual([coadd]);
    await plannedVisits(coadd.fileSetName);
    expect(planVisits).toHaveBeenCalledTimes(2);
});
