import type { LevelManifest } from '@roman-explorer/data/@types/levels/LevelManifest';
import type { OverlayScene } from '../../../../@types/overlay/OverlayScene';

/** `scene` with every coadd's manifest from `manifests` (by fileSetName) filled in. */
export function withManifests(
    scene: OverlayScene,
    manifests: Record<string, LevelManifest>,
): OverlayScene {
    return {
        cells: scene.cells.map((cell) => ({
            ...cell,
            coadds: cell.coadds.map((coadd) => ({
                ...coadd,
                manifest: manifests[coadd.ref.fileSetName] ?? coadd.manifest,
            })),
        })),
    };
}
