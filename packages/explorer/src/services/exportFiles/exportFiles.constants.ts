import type { ExportFormat } from '../../@types/mosaic/export/ExportFormat';
import type { ExportPlace } from './@types/ExportPlace';
import { pickFilePlace } from './places/pickFilePlace';
import { pickFolderPlace } from './places/pickFolderPlace';

/** Each format's picker: a folder of TIFFs, or one PSB. */
export const PICK_PLACE: Record<ExportFormat, (baseName: string) => Promise<ExportPlace>> = {
    tiffSet: pickFolderPlace,
    psb: pickFilePlace,
};

/** The DOMException a picker rejects with when the person dismisses it. */
export const PICKER_DISMISSED = 'AbortError';

/** The picker each format needs on the picked path; without it the export downloads. */
export const PICKER_NAME: Record<ExportFormat, string> = {
    tiffSet: 'showDirectoryPicker',
    psb: 'showSaveFilePicker',
};
