import type { ExportState } from '../../@types/store/slices/ExportState';

export const EXPORT_INITIAL_STATE: ExportState = {
    request: { level: 2, format: 'tiffSet', skipped: [] },
    job: { kind: 'idle' },
};

/** The export needs the dev server's levels, WebGPU for the tile reader and File System Access for the target. */
export const EXPORT_SUPPORTED: boolean =
    import.meta.env.DEV && 'gpu' in navigator && 'showDirectoryPicker' in window;
