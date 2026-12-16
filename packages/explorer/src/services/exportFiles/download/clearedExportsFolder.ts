import { EXPORTS_FOLDER } from './download.constants';

/**
 * The private file system's exports folder, emptied first: Chromium cancels a download whose file is removed under
 * it, so the last handed-over copy stays until the next export, which clears it here.
 */
export async function clearedExportsFolder(): Promise<FileSystemDirectoryHandle> {
    const root = await navigator.storage.getDirectory();
    await root.removeEntry(EXPORTS_FOLDER, { recursive: true }).catch(() => {}); // none yet
    return root.getDirectoryHandle(EXPORTS_FOLDER, { create: true });
}
