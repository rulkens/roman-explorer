import type { LevelManifest } from '@roman-explorer/data/@types/levels/LevelManifest';

/** The coadds whose requests wait on a build: those in `toBuild` whose manifest has not arrived. */
export function waitingCoadds(
    toBuild: readonly string[],
    manifests: Readonly<Record<string, LevelManifest>>,
): Set<string> {
    return new Set(toBuild.filter((name) => !manifests[name]));
}
