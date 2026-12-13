import type { OverlayScene } from '../../../../@types/overlay/OverlayScene';
import { chunkKeyOf } from '../../../../utils/levels/chunkKeyOf';

/** The resident chunks `setScene` keeps: those whose coadd is still in the scene (null: a cleared overlay keeps none). */
export function residentInScene(ids: string[], scene: OverlayScene | null): string[] {
    if (!scene) return [];
    const inScene = new Set(
        scene.cells.flatMap(({ coadds }) => coadds.map(({ ref }) => ref.fileSetName)),
    );
    return ids.filter((id) => inScene.has(chunkKeyOf(id).fileSetName));
}
