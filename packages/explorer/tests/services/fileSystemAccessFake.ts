// An in-memory File System Access tree: what the export target calls, and nothing else.
// Like Chromium, a writable edits a swap copy that `close` commits and `abort` discards,
// and an entry with an open writable cannot be removed.

const domError = (name: string) => new DOMException(name, name);

function resized(bytes: Uint8Array, size: number): Uint8Array {
    const next = new Uint8Array(size);
    next.set(bytes.subarray(0, size));
    return next;
}

export class FakeFile {
    readonly kind = 'file';
    openWritables = 0;
    constructor(
        readonly name: string,
        public bytes: Uint8Array,
        private readonly parent: FakeDirectory,
    ) {}

    busy(): boolean {
        return this.openWritables > 0;
    }

    async getFile() {
        return { size: this.bytes.length };
    }

    async createWritable({ keepExistingData = false } = {}) {
        let swap: Uint8Array = keepExistingData ? this.bytes.slice() : new Uint8Array(0);
        this.openWritables++;
        return {
            truncate: async (size: number) => {
                swap = resized(swap, size);
            },
            write: async ({ position, data }: { position: number; data: Uint8Array }) => {
                const end = position + data.length;
                if (end > swap.length) swap = resized(swap, end);
                swap.set(data, position);
            },
            close: async () => {
                this.bytes = swap;
                this.openWritables--;
            },
            abort: async () => {
                swap = new Uint8Array(0);
                this.openWritables--;
            },
        };
    }

    async remove() {
        if (this.busy()) throw domError('NoModificationAllowedError');
        this.parent.entries.delete(this.name);
    }
}

export class FakeDirectory {
    readonly kind = 'directory';
    readonly entries = new Map<string, FakeDirectory | FakeFile>();

    busy(): boolean {
        return [...this.entries.values()].some((entry) => entry.busy());
    }

    async getDirectoryHandle(name: string, { create = false } = {}) {
        const entry = this.entries.get(name);
        if (entry instanceof FakeFile) throw domError('TypeMismatchError');
        if (entry) return entry;
        if (!create) throw domError('NotFoundError');
        return this.dir(name);
    }

    async getFileHandle(name: string, { create = false } = {}) {
        const entry = this.entries.get(name);
        if (entry instanceof FakeDirectory) throw domError('TypeMismatchError');
        if (entry) return entry;
        if (!create) throw domError('NotFoundError');
        return this.file(name, new Uint8Array(0));
    }

    async removeEntry(name: string, { recursive = false } = {}) {
        const entry = this.entries.get(name);
        if (!entry) throw domError('NotFoundError');
        if (entry.busy()) throw domError('NoModificationAllowedError');
        if (entry instanceof FakeDirectory && entry.entries.size > 0 && !recursive) {
            throw domError('InvalidModificationError');
        }
        this.entries.delete(name);
    }

    dir(name: string): FakeDirectory {
        const dir = new FakeDirectory();
        this.entries.set(name, dir);
        return dir;
    }

    file(name: string, bytes: Uint8Array): FakeFile {
        const file = new FakeFile(name, bytes, this);
        this.entries.set(name, file);
        return file;
    }

    /** What Chromium's save picker does on confirm: creates the file, or empties the one it names. */
    savePick(name: string): FakeFile {
        return this.file(name, new Uint8Array(0));
    }
}
