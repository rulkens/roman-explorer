import type { BuildBoard } from '../../@types/devServer/BuildBoard';
import type { CoaddBuild } from '../../@types/levels/build/CoaddBuild';
import { BUILDING_PHASES, IDLE_BUILD } from './levels.constants';

/** An empty board; entries appear on a coadd's first signal and are never dropped (one per coadd asked for). */
export function createBuildBoard(): BuildBoard {
    const builds = new Map<string, CoaddBuild>();
    const listeners = new Set<(build: CoaddBuild) => void>();
    function change(fileSetName: string, fields: Partial<CoaddBuild>) {
        const build = { ...IDLE_BUILD, ...builds.get(fileSetName), ...fields, fileSetName };
        builds.set(fileSetName, build);
        listeners.forEach((listener) => listener(build));
    }
    function building(fileSetName: string) {
        const phase = builds.get(fileSetName)?.phase;
        return phase !== undefined && BUILDING_PHASES.includes(phase);
    }
    return {
        get: (fileSetName) => builds.get(fileSetName),
        building,
        queued(fileSetName) {
            if (building(fileSetName)) return;
            change(fileSetName, { ...IDLE_BUILD, phase: 'queued' });
        },
        running: (fileSetName) => change(fileSetName, { phase: 'running' }),
        stage: (fileSetName, stage) =>
            change(fileSetName, { phase: 'running', stage, stageDone: 0 }),
        read: (fileSetName, read, total) => change(fileSetName, { read, total }),
        step: (fileSetName, stageDone) => change(fileSetName, { stageDone }),
        done: (fileSetName) => change(fileSetName, { phase: 'done', stage: null }),
        failed: (fileSetName, reason) => change(fileSetName, { phase: 'failed', reason }),
        dropped: (fileSetName) => change(fileSetName, IDLE_BUILD),
        subscribe(listener) {
            listeners.add(listener);
            return () => void listeners.delete(listener);
        },
    };
}
