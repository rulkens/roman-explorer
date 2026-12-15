import type { LevelManifest } from '@roman-explorer/data/@types/levels/LevelManifest';

/**
 * The coadds whose requests wait on a build: those in `toBuild` whose manifest has not arrived, and those the
 * dev server is `building` (a cold coadd, or a previewed one building down to a level the view asks for).
 */
export function waitingCoadds(
    toBuild: readonly string[],
    manifests: Readonly<Record<string, LevelManifest>>,
    building: readonly string[],
): Set<string> {
    return new Set([...toBuild.filter((name) => !manifests[name]), ...building]);
}
