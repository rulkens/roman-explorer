import type { CoaddBuild } from '@roman-explorer/data/@types/levels/build/CoaddBuild';
import { BUILD_STAGES } from '@roman-explorer/data/devServer/levels.constants';
import type { PrepStageProgress } from '../../@types/levels/build/PrepStageProgress';
import { stageFraction } from './stageFraction';

const sum = (values: number[]) => values.reduce((a, b) => a + b, 0);

/** The area's progress per Prepare step, in `BUILD_STAGES` order; null for no coadds. */
export function prepStages(builds: CoaddBuild[]): PrepStageProgress[] | null {
    if (builds.length === 0) return null;
    const sizesKnown = builds.every((build) => build.phase === 'done' || build.total > 0);
    return BUILD_STAGES.map((stage): PrepStageProgress => {
        const fractions = builds.map((build) => stageFraction(build, stage));
        const coaddsPast = fractions.filter((fraction) => fraction === 1).length;
        const failed = builds.find((build) => build.phase === 'failed' && build.stage === stage);
        const running = builds.some((build) => build.phase === 'running' && build.stage === stage);
        // Counted, not compared to the mean: a mean of near-1 fractions can round to 1.
        const done = coaddsPast === builds.length;
        return {
            stage,
            fraction: sum(fractions) / builds.length,
            status: failed ? 'failed' : done ? 'done' : running ? 'running' : 'pending',
            coaddsPast,
            coaddsTotal: builds.length,
            read: sum(builds.map((build) => build.read)),
            total: sum(builds.map((build) => build.total)),
            sizesKnown,
            reason: failed?.reason ?? null,
        };
    });
}
