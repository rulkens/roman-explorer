import type { ExportState } from '../../@types/store/slices/ExportState';

export const EXPORT_INITIAL_STATE: ExportState = {
    request: { level: 2, format: 'tiffSet', skipped: [] },
    job: { kind: 'idle' },
};

/**
 * The export needs the dev server's levels, WebGPU for the tile reader and writable file handles: a picked folder
 * or file where the browser has the pickers, else the origin's private file system and a download.
 */
export const EXPORT_SUPPORTED: boolean =
    import.meta.env.DEV &&
    'gpu' in navigator &&
    typeof FileSystemFileHandle !== 'undefined' &&
    'createWritable' in FileSystemFileHandle.prototype;
