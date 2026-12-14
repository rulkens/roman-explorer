import type { CoaddRef } from '../../@types/levels/CoaddRef';

/**
 * A coadd's planned visits, which a build takes instead of its cached manifest's: a set made stale by
 * a build-field change reads as absent, and would rebuild from its coadd alone. The plan is read once,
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
