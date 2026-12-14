import { mkdirSync, mkdtempSync, readdirSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { afterEach, expect, test } from 'vitest';
import { createLevelStore } from '../../src/devServer/levels/levelStore';
import type { LevelManifest } from '../../src/@types/levels/LevelManifest';
import { LEVEL_BUILD_FIELDS } from '../../src/devServer/levels/cache/levelBuild.constants';

const chunkOf = (fileSetName: string, cx: number, values = 1) => ({
    key: { fileSetName, level: 0, cx, cy: 0 },
    width: 1,
    height: 1,
    gutter: 0,
    data: new Float32Array(values),
    mask: new Uint8Array(1),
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

    const manifest = {
        ...LEVEL_BUILD_FIELDS,
        coadd: { program: 1020, fileSetName },
        visits: [fileSetName],
    } as LevelManifest;
    await store.write(manifest, [chunkOf(fileSetName, 0)], edges);
    expect(readdirSync(dir).sort()).toEqual(['L0', 'edges.f32.gz', 'manifest.json']);
    expect(readdirSync(join(dir, 'L0')).sort()).toEqual(['0_0.f16.gz', '0_0.mask.gz']);
});

test('a write that fails part-way leaves nothing behind', async () => {
    parent = mkdtempSync(join(tmpdir(), 'rx-store-'));
    const fileSetName = 'r01020_p_v04003001005001_142p27x59y40_f158';
    const store = createLevelStore(parent);
    const manifest = {
        ...LEVEL_BUILD_FIELDS,
        coadd: { program: 1020, fileSetName },
        visits: [fileSetName],
    } as LevelManifest;
    // Two values in a 1 × 1 chunk overrun its body: the second chunk throws after the first has landed.
    const broken = chunkOf(fileSetName, 1, 2);

    await expect(store.write(manifest, [chunkOf(fileSetName, 0), broken], edges)).rejects.toThrow();
    expect(readdirSync(parent)).toEqual([]);
    expect(await store.readManifest(fileSetName)).toBeNull();
});

// Two dev servers share the cache: the slower build of a coadd finds the faster one's finished folder.
test('a write that finds a current manifest keeps that folder and discards its own', async () => {
    parent = mkdtempSync(join(tmpdir(), 'rx-store-'));
    const fileSetName = 'r01020_p_v04003001005001_142p27x59y40_f158';
    const store = createLevelStore(parent);
    const coadd = { program: 1020, fileSetName };
    const first = {
        ...LEVEL_BUILD_FIELDS,
        coadd,
        histogram: 'first',
        visits: [fileSetName],
    } as unknown as LevelManifest;
    const second = {
        ...LEVEL_BUILD_FIELDS,
        coadd,
        histogram: 'second',
        visits: [fileSetName],
    } as unknown as LevelManifest;
    await store.write(first, [chunkOf(fileSetName, 0)], edges);
    const chunk = { fileSetName, level: 0, cx: 0, cy: 0 };
    const firstBytes = await store.readChunk(chunk);

    await store.write(second, [{ ...chunkOf(fileSetName, 0), data: new Float32Array([2]) }], edges);
    expect(await store.readManifest(fileSetName)).toEqual(first);
    expect(await store.readChunk(chunk)).toEqual(firstBytes);
    expect(readdirSync(parent)).toEqual([fileSetName]);
});

test('a manifest built with other build constants counts as absent', async () => {
    parent = mkdtempSync(join(tmpdir(), 'rx-store-'));
    const fileSetName = 'r01020_p_v04003001005001_142p27x59y40_f158';
    const store = createLevelStore(parent);
    const dir = join(parent, fileSetName);
    const built = {
        ...LEVEL_BUILD_FIELDS,
        coadd: { program: 1020, fileSetName },
        visits: [fileSetName],
    };
    await store.write(built as LevelManifest, [chunkOf(fileSetName, 0)], edges);
    expect(await store.readManifest(fileSetName)).not.toBeNull();

    const stale = { ...built, chunkPx: LEVEL_BUILD_FIELDS.chunkPx + 1 };
    writeFileSync(join(dir, 'manifest.json'), JSON.stringify(stale));
    expect(await store.readManifest(fileSetName)).toBeNull();
});

const chunksAt = (fileSetName: string, levels: number[]) =>
    levels.map((level) => ({
        ...chunkOf(fileSetName, 0),
        key: { fileSetName, level, cx: 0, cy: 0 },
    }));
const manifestOf = (fileSetName: string, histogram: string, visits = [fileSetName]) =>
    ({
        ...LEVEL_BUILD_FIELDS,
        coadd: { program: 1020, fileSetName },
        histogram,
        visits,
    }) as unknown as LevelManifest;

test('a full write replaces a partial set; a partial write keeps a full one', async () => {
    parent = mkdtempSync(join(tmpdir(), 'rx-store-'));
    const fileSetName = 'r01020_p_v04003001005001_142p27x59y40_f158';
    const store = createLevelStore(parent);

    await store.write(manifestOf(fileSetName, 'partial'), chunksAt(fileSetName, [3, 4, 5]), edges);
    expect([await store.hasLevel(fileSetName, 0), await store.hasLevel(fileSetName, 3)]).toEqual([
        false,
        true,
    ]);

    const full = manifestOf(fileSetName, 'full');
    await store.write(full, chunksAt(fileSetName, [0, 1, 2, 3, 4, 5]), edges);
    expect(await store.readManifest(fileSetName)).toEqual(full);
    expect(await store.hasLevel(fileSetName, 0)).toBe(true);

    await store.write(manifestOf(fileSetName, 'again'), chunksAt(fileSetName, [3, 4, 5]), edges);
    expect(await store.readManifest(fileSetName)).toEqual(full);
    expect(await store.hasLevel(fileSetName, 0)).toBe(true);
    expect(readdirSync(parent)).toEqual([fileSetName]);
});

test('coaddsWithLevel lists partial and full sets, not a temp folder nor a stale-version set', async () => {
    parent = mkdtempSync(join(tmpdir(), 'rx-store-'));
    const [full, partial, stale] = ['59y40', '59y41', '59y42'].map(
        (cell) => `r01020_p_v04003001005001_142p27x${cell}_f158`,
    );
    const store = createLevelStore(parent);
    await store.write(manifestOf(full, 'full'), chunksAt(full, [0, 3]), edges);
    await store.write(manifestOf(partial, 'partial'), chunksAt(partial, [3]), edges);
    await store.write(manifestOf(stale, 'stale'), chunksAt(stale, [0, 3]), edges);
    writeFileSync(join(parent, stale, 'manifest.json'), JSON.stringify({ version: 1 }));
    // A crashed build's folder: a current manifest and an L3, under a temp name.
    const temp = join(parent, `${full}.tmpXYZ`);
    mkdirSync(join(temp, 'L3'), { recursive: true });
    writeFileSync(join(temp, 'manifest.json'), JSON.stringify(manifestOf(full, 'temp')));

    expect(await store.coaddsWithLevel(3)).toEqual(new Set([full, partial]));
    expect(await store.coaddsWithLevel(0)).toEqual(new Set([full]));
});

const STACKED = 'r01020_p_v04003001005001_142p27x59y40_f158';
const DONOR = 'r01020_p_v04003001006001_142p27x59y40_f158';
const OTHER = 'r01020_p_v04003001007001_142p27x59y40_f158';

test('a manifest written without visits reads as built from its own coadd', async () => {
    parent = mkdtempSync(join(tmpdir(), 'rx-store-'));
    const dir = join(parent, STACKED);
    mkdirSync(join(dir, 'L3'), { recursive: true });
    const coadd = { program: 1020, fileSetName: STACKED };
    writeFileSync(join(dir, 'manifest.json'), JSON.stringify({ ...LEVEL_BUILD_FIELDS, coadd }));

    const manifest = await createLevelStore(parent).readManifest(STACKED);
    expect(manifest?.visits).toEqual([STACKED]);
});

test('a write from other visits replaces a set that holds its levels; one from the same visits in another order keeps it', async () => {
    parent = mkdtempSync(join(tmpdir(), 'rx-store-'));
    const store = createLevelStore(parent);
    await store.write(manifestOf(STACKED, 'alone'), chunksAt(STACKED, [0, 3]), edges);

    const stacked = manifestOf(STACKED, 'stacked', [STACKED, DONOR, OTHER]);
    await store.write(stacked, chunksAt(STACKED, [3]), edges);
    expect(await store.readManifest(STACKED)).toEqual(stacked);

    const reordered = manifestOf(STACKED, 'reordered', [STACKED, OTHER, DONOR]);
    await store.write(reordered, chunksAt(STACKED, [3]), edges);
    expect(await store.readManifest(STACKED)).toEqual(stacked);
});

test('write refuses visits whose first is not the coadd', async () => {
    parent = mkdtempSync(join(tmpdir(), 'rx-store-'));
    const store = createLevelStore(parent);
    await expect(
        store.write(manifestOf(STACKED, 'x', [DONOR, STACKED]), chunksAt(STACKED, [3]), edges),
    ).rejects.toThrow(/visits start at/);
    expect(readdirSync(parent)).toEqual([]);
});
