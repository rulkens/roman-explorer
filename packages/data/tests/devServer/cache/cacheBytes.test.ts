import { mkdir, mkdtemp, writeFile } from 'node:fs/promises';
import * as fs from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { afterEach, expect, test, vi } from 'vitest';
import { cacheBytes } from '../../../src/devServer/levels/cache/cacheBytes';

vi.mock('node:fs/promises', async (importOriginal) => {
    const actual = await importOriginal<typeof fs>();
    return { ...actual, readdir: vi.fn(actual.readdir), stat: vi.fn(actual.stat) };
});

const gone = () => Object.assign(new Error('ENOENT: gone mid-walk'), { code: 'ENOENT' });

async function cacheWith(files: Record<string, number>) {
    const root = await mkdtemp(join(tmpdir(), 'cache-bytes-'));
    for (const [path, size] of Object.entries(files)) {
        await mkdir(join(root, path, '..'), { recursive: true });
        await writeFile(join(root, path), Buffer.alloc(size));
    }
    return root;
}

// mockReset puts back the real implementation each vi.fn was made with.
afterEach(() => {
    vi.mocked(fs.readdir).mockReset();
    vi.mocked(fs.stat).mockReset();
});

test('a missing root is 0', async () => {
    expect(await cacheBytes(join(tmpdir(), 'no-such-levels-cache'))).toBe(0);
});

test("a write's temp and retired folders are not counted", async () => {
    const root = await cacheWith({
        'a/manifest.json': 10,
        'a/L3/0_0.f16.gz': 5,
        'a.tmpXy12/manifest.json': 100,
        'a.tmpXy12.old/manifest.json': 1000,
    });
    expect(await cacheBytes(root)).toBe(15);
});

test('a set or file that vanishes mid-walk counts as 0, the rest still adds up', async () => {
    const root = await cacheWith({ 'a/manifest.json': 10, 'b/manifest.json': 20, 'c/x': 40 });
    const { readdir, stat } = await vi.importActual<typeof fs>('node:fs/promises');
    vi.mocked(fs.readdir).mockImplementation(((path: string, options: object) =>
        path === join(root, 'b')
            ? Promise.reject(gone())
            : readdir(path, options as never)) as typeof fs.readdir);
    vi.mocked(fs.stat).mockImplementation(((path: string) =>
        path === join(root, 'c', 'x') ? Promise.reject(gone()) : stat(path)) as typeof fs.stat);
    expect(await cacheBytes(root)).toBe(10);
});

test('a root that cannot be read rejects, rather than reading as empty', async () => {
    const root = await cacheWith({ 'a/manifest.json': 10 });
    await expect(cacheBytes(join(root, 'a', 'manifest.json'))).rejects.toThrow(/ENOTDIR/);
});
