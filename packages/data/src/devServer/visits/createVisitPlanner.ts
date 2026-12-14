import type { CoaddRef } from '../../@types/levels/CoaddRef';

/**
 * A coadd's visits as its region's rule plans them: the one source of a build's visits, because a cached
 * manifest's list is gone once a build-field change makes the set read as absent. The plan is read once,
 * on the first ask (~2 s on the full inventory); a failed read is dropped so the next ask retries.
 */
export function createVisitPlanner(
    planVisits: () => Promise<ReadonlyMap<string, CoaddRef[]>>,
): (fileSetName: string) => Promise<CoaddRef[]> {
    let plan: Promise<ReadonlyMap<string, CoaddRef[]>> | undefined;
    return async (fileSetName) => {
        plan ??= planVisits().catch((error) => ((plan = undefined), Promise.reject(error)));
        const visits = (await plan).get(fileSetName);
        if (!visits) throw new Error(`levels: ${fileSetName} is not in the visit plan`);
        return visits;
    };
}
