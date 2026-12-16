import type { BuildStage } from '@roman-explorer/data/@types/levels/build/BuildStage';
import type { CoaddBuild } from '@roman-explorer/data/@types/levels/build/CoaddBuild';
import { BUILD_STAGES } from '@roman-explorer/data/devServer/levels.constants';

/**
 * How far one coadd's build is through `stage`, 0–1: `source` by its bytes, `verify` and `stack` by the
 * visits they have done (each decodes every visit), the rest from 0 to 1. Failed in `stage` → 0.
 */
export function stageFraction(build: CoaddBuild, stage: BuildStage): number {
    if (build.phase === 'done') return 1;
    if (build.stage === null) return 0;
    const at = BUILD_STAGES.indexOf(build.stage);
    const here = BUILD_STAGES.indexOf(stage);
    if (at > here) return 1;
    if (at < here || build.phase !== 'running') return 0;
    if (stage !== 'source') return build.stageDone;
    return build.total > 0 ? build.read / build.total : 0;
}
