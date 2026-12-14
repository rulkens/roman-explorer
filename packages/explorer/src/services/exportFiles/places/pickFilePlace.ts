import { PSB_EXTENSION } from '../../../utils/mosaic/export/encoding/psb/psb.constants';
import type { ExportPlace } from '../@types/ExportPlace';
import { PSB_FILE_TYPE } from './places.constants';

/** Picks the file to save; abort removes it, since a job that never finished leaves nothing worth keeping. */
export async function pickFilePlace(baseName: string): Promise<ExportPlace> {
    // Chromium creates the file, or empties the one it names, when the person confirms the picker:
    // whatever it held is gone before the export writes a byte.
    const handle = await showSaveFilePicker({
        suggestedName: `${baseName}${PSB_EXTENSION}`,
        types: [PSB_FILE_TYPE],
    });
    return {
        name: handle.name,
        file: async () => handle,
        // Without `remove` (not Chromium) the empty file stays: better than a throw in the saga's cleanup.
        removeCreated: async () => {
            await handle.remove?.();
        },
    };
}
