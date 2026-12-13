import type { LevelManifest } from '@roman-explorer/data/@types/levels/LevelManifest';
import type { OverlayScene } from '../../../../@types/overlay/OverlayScene';

/** The manifests whose coadd is still in the scene, so an area change drops them (null: a cleared overlay keeps none). */
export function manifestsInScene(
    manifests: Record<string, LevelManifest>,
    scene: OverlayScene | null,
): Record<string, LevelManifest> {
    if (!scene) return {};
    const inScene = new Set(
        scene.cells.flatMap(({ coadds }) => coadds.map(({ ref }) => ref.fileSetName)),
    );
    return Object.fromEntries(Object.entries(manifests).filter(([name]) => inScene.has(name)));
}
