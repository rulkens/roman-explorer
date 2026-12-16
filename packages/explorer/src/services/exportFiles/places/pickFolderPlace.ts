import type { ExportPlace } from '../@types/ExportPlace';
import { errorNamed } from '../utils/errorNamed';
import { ENTRY_IS_FILE, ENTRY_MISSING } from './places.constants';

// Probes without `create`: getDirectoryHandle({ create: true }) would open a folder the person already has.
async function isTaken(parent: FileSystemDirectoryHandle, name: string): Promise<boolean> {
    try {
        await parent.getDirectoryHandle(name);
        return true;
    } catch (error) {
        if (errorNamed(error, ENTRY_MISSING)) return false;
        if (errorNamed(error, ENTRY_IS_FILE)) return true;
        throw error;
    }
}

/** Picks a folder and creates `<baseName>/` in it, or the first free `<baseName> (n)/`. */
export async function pickFolderPlace(baseName: string): Promise<ExportPlace> {
    const parent = await showDirectoryPicker({ mode: 'readwrite' });
    let name = baseName;
    // Check, then create: the API has no exclusive create, so a folder made in between would be shared.
    for (let n = 2; await isTaken(parent, name); n++) name = `${baseName} (${n})`;
    const folder = await parent.getDirectoryHandle(name, { create: true });
    return {
        name,
        file: (file) => folder.getFileHandle(file, { create: true }),
        removeCreated: () => parent.removeEntry(name, { recursive: true }),
    };
}
