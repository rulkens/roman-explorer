import type { OverlayScene } from '../../../@types/overlay/OverlayScene';
import { windowView } from '../../../utils/display/frame/windowView';
import type { DrawSource } from '../@types/DrawSource';
import type { FrameDraws } from '../@types/FrameDraws';
import { drawBackground } from '../utils/drawBackground';
import { planDraws } from '../utils/planDraws';
import { viewAnchor } from '../utils/viewAnchor';
import type { createSceneMeshes } from './sceneMeshes';
import type { createTextures } from './textures';

/**
 * The scene's resident chunks as a frame view's draws, planned over the view its window covers: their meshes from
 * `meshes`, their textures from `textures`.
 */
export function sceneDraws(
    scene: OverlayScene,
    textures: ReturnType<typeof createTextures>,
    meshes: ReturnType<typeof createSceneMeshes>,
): FrameDraws<DrawSource> {
    return {
        plan: ({ view, window }, display) =>
            planDraws(
                scene,
                windowView(view, window),
                display.layers,
                display.groupWeights.length,
                textures.has,
            ).groups,
        record: (source, m, display) => ({
            anchor: viewAnchor(m, meshes.of(source).anchor),
            filter: source.coadd.filter,
            background: drawBackground(display, source),
            level: source.chunk.key.level,
        }),
        mesh: (source) => meshes.of(source),
        bindGroup: (source, layout, records) => textures.bindGroup(source.id, layout, records),
    };
}
