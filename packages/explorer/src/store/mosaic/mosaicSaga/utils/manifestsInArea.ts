import type { LevelManifest } from '@roman-explorer/data/@types/levels/LevelManifest';

/** The manifests whose coadd is in `area` (`areaCoadds`), so a filter toggled off and on keeps its own and an area change drops them. */
export function manifestsInArea(
    manifests: Record<string, LevelManifest>,
    area: Set<string>,
): Record<string, LevelManifest> {
    return Object.fromEntries(Object.entries(manifests).filter(([name]) => area.has(name)));
}
