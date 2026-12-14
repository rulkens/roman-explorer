import type { CoaddBuild } from '@roman-explorer/data/@types/levels/build/CoaddBuild';
import { BUILD_STAGES } from '@roman-explorer/data/devServer/levels.constants';
import type { PrepStageProgress } from '../../@types/levels/build/PrepStageProgress';
import { stageFraction } from './stageFraction';

/** The area's progress per Prepare step, in `BUILD_STAGES` order; null for no coadds. */
export function prepStages(builds: CoaddBuild[]): PrepStageProgress[] | null {
    if (builds.length === 0) return null;
    const sizesKnown = builds.every((build) => build.phase === 'done' || build.total > 0);
    return BUILD_STAGES.map((stage): PrepStageProgress => {
        const fractions = builds.map((build) => stageFraction(build, stage));
        const coaddsPast = fractions.filter((fraction) => fraction === 1).length;
        // Failed before any stage was entered counts as failed in the first.
        const failed = builds.filter(
            (build) => build.phase === 'failed' && (build.stage ?? 'source') === stage,
        );
        const running = builds.some((build) => build.phase === 'running' && build.stage === stage);
        // Counted, not compared to the mean: a mean of near-1 fractions can round to 1.
        const done = coaddsPast === builds.length;
        return {
            stage,
            fraction: fractions.reduce((a, b) => a + b, 0) / builds.length,
            status: failed.length > 0 ? 'failed' : done ? 'done' : running ? 'running' : 'pending',
            coaddsPast,
            coaddsTotal: builds.length,
            read: builds.reduce((a, build) => a + build.read, 0),
            total: builds.reduce((a, build) => a + build.total, 0),
            sizesKnown,
            coaddsFailed: failed.length,
            reason: failed[0]?.reason ?? null,
        };
    });
}
