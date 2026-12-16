/** Test-only: writes the synthetic coadd as `build-previews` does, the manifest, the edges and L3–L5 only. */
import { buildCoaddLevels } from '../../../src/devServer/levels/buildCoaddLevels';
import { createLevelStore } from '../../../src/devServer/levels/levelStore';
import { PREVIEW_FINEST_LEVEL } from '../../../src/utils/levels/levels.constants';
import { coadd, fakeReader, silentReport, syntheticAsdf } from './syntheticCoadd';

export async function writePreview(root: string): Promise<void> {
    const quiet = { info() {}, warn() {} };
    await buildCoaddLevels(
        [coadd],
        fakeReader(syntheticAsdf()),
        createLevelStore(root),
        quiet,
        silentReport,
        PREVIEW_FINEST_LEVEL,
    );
}
