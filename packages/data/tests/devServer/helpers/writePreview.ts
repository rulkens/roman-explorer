/** Test-only: writes the synthetic coadd as `build-previews` does, the manifest, the edges and L3–L5 only. */
import type { LevelStore } from '../../../src/@types/devServer/LevelStore';
import { buildCoaddLevels } from '../../../src/devServer/levels/buildCoaddLevels';
import { createLevelStore } from '../../../src/devServer/levels/levelStore';
import { coadd, fakeReader, silentReport, syntheticAsdf } from './syntheticCoadd';

export async function writePreview(root: string): Promise<void> {
    const store = createLevelStore(root);
    const preview: LevelStore = {
        ...store,
        write: (manifest, chunks, edges) =>
            store.write(
                manifest,
                chunks.filter((chunk) => chunk.key.level >= 3),
                edges,
            ),
    };
    const quiet = { info() {}, warn() {} };
    await buildCoaddLevels(coadd, fakeReader(syntheticAsdf()), preview, quiet, silentReport);
}
