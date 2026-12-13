import { mkdirSync, mkdtempSync, readdirSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { afterEach, expect, test } from 'vitest';
import { createLevelStore } from '../../src/devServer/levels/levelStore';
import type { LevelManifest } from '../../src/@types/levels/LevelManifest';

const chunkOf = (fileSetName: string, cx: number, values = 1) => ({
    key: { fileSetName, level: 0, cx, cy: 0 },
    width: 1,
    height: 1,
    gutter: 0,
    data: new Float32Array(values),
});
const edges = { width: 1, height: 1, data: new Float32Array(1) };

let parent = '';
afterEach(() => rmSync(parent, { recursive: true, force: true }));

test('a fileSetName outside the root is refused and writes nothing', async () => {
    parent = mkdtempSync(join(tmpdir(), 'rx-store-'));
    const store = createLevelStore(join(parent, 'levels'));
    const fileSetName = '../escape';
    const manifest = { coadd: { program: 1020, fileSetName } } as LevelManifest;

    await expect(store.write(manifest, [chunkOf(fileSetName, 0)], edges)).rejects.toThrow(
        /outside/,
    );
    await expect(store.readManifest('..')).rejects.toThrow(/outside/);
    expect(readdirSync(parent)).toEqual([]);
});

test('a version-3 manifest counts as absent; the rebuild leaves no v3 file', async () => {
    parent = mkdtempSync(join(tmpdir(), 'rx-store-'));
    const fileSetName = 'r01020_p_v04003001005001_142p27x59y40_f158';
    const dir = join(parent, fileSetName);
    mkdirSync(join(dir, 'L0'), { recursive: true });
    writeFileSync(join(dir, 'manifest.json'), JSON.stringify({ version: 3 }));
    writeFileSync(join(dir, 'edges.f32'), '');
    writeFileSync(join(dir, 'L0', '0_0.f32'), '');
    const store = createLevelStore(parent);
    expect(await store.readManifest(fileSetName)).toBeNull();

    const manifest = { version: 4, coadd: { program: 1020, fileSetName } } as LevelManifest;
    await store.write(manifest, [chunkOf(fileSetName, 0)], edges);
    expect(readdirSync(dir).sort()).toEqual(['L0', 'edges.f32.gz', 'manifest.json']);
    expect(readdirSync(join(dir, 'L0'))).toEqual(['0_0.f16.gz']);
});

test('a write that fails part-way leaves no manifest', async () => {
    parent = mkdtempSync(join(tmpdir(), 'rx-store-'));
    const fileSetName = 'r01020_p_v04003001005001_142p27x59y40_f158';
    const store = createLevelStore(parent);
    const manifest = { version: 4, coadd: { program: 1020, fileSetName } } as LevelManifest;
    // Two values in a 1 × 1 chunk overrun its body: the second chunk throws after the first has landed.
    const broken = chunkOf(fileSetName, 1, 2);

    await expect(store.write(manifest, [chunkOf(fileSetName, 0), broken], edges)).rejects.toThrow();
    expect(readdirSync(join(parent, fileSetName, 'L0'))).toEqual(['0_0.f16.gz']);
    expect(await store.readManifest(fileSetName)).toBeNull();
});
