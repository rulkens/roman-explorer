import { mkdirSync, mkdtempSync, readdirSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { afterEach, expect, test } from 'vitest';
import { buildCoaddLevels } from '../../src/devServer/levels/buildCoaddLevels';
import { createLevelStore } from '../../src/devServer/levels/levelStore';
import { decodeChunk } from '../../src/utils/levels/decodeChunk';
import { coadd, fakeReader, syntheticAsdf } from './syntheticCoadd';

const toBuffer = (bytes: Uint8Array) =>
    bytes.buffer.slice(bytes.byteOffset, bytes.byteOffset + bytes.byteLength) as ArrayBuffer;

const logger = { info: () => {}, warn: () => {} };

const roots: string[] = [];
function tempRoot(): string {
    const root = mkdtempSync(join(tmpdir(), 'rx-levels-'));
    roots.push(root);
    return root;
}
afterEach(() => roots.splice(0).forEach((root) => rmSync(root, { recursive: true, force: true })));

test('a build writes every chunk, the edges and the manifest', async () => {
    const root = tempRoot();
    const store = createLevelStore(root);
    const manifest = await buildCoaddLevels(coadd, fakeReader(syntheticAsdf()), store, logger);

    const dir = join(root, coadd.fileSetName);
    const counts = [0, 1, 2, 3, 4, 5].map(
        (k) => readdirSync(join(dir, `L${k}`)).filter((f) => f.endsWith('.f32')).length,
    );
    expect(counts).toEqual([64, 16, 4, 1, 1, 1]);
    expect(readdirSync(dir).sort()).toEqual([
        'L0',
        'L1',
        'L2',
        'L3',
        'L4',
        'L5',
        'edges.f32',
        'manifest.json',
    ]);

    const key = { fileSetName: coadd.fileSetName, level: 5, cx: 0, cy: 0 };
    const top = decodeChunk(toBuffer(await store.readChunk(key)), key);
    expect([top.width, top.height]).toEqual([152, 152]);
    // Every 32 × 32 block of [1, 2, 3, 4] columns means 2.5; the gutter lies past the core edge.
    const ring = (x: number, y: number) => x === 0 || y === 0 || x === 151 || y === 151;
    top.data.forEach((v, i) => {
        const x = i % 152;
        const y = Math.floor(i / 152);
        if (ring(x, y)) expect(v).toBeNaN();
        else expect(v).toBe(2.5);
    });

    const edges = decodeChunk(toBuffer(await store.readEdges(coadd.fileSetName)), key);
    expect([edges.width, edges.height]).toEqual([625, 100]);

    expect(manifest.levels).toBe(6);
    expect(manifest.version).toBe(2);
    expect(manifest.sigma.cells).toBe(6);
    expect(manifest.sigma.levels.map((grid) => grid.length)).toEqual([36, 36, 36, 36, 36, 36]);
    expect(manifest.chunkPx).toBe(600);
    expect(manifest.filter).toBe('F158');
    expect(manifest.wcs.crpix).toEqual([-40800.5, 50399.5]);
    expect(await store.readManifest(coadd.fileSetName)).toEqual(manifest);
});

test('an interrupted build leaves no manifest', async () => {
    const root = tempRoot();
    // A non-empty directory where the 10th chunk (L0, cx 1, cy 1) must land makes its rename fail.
    const blocker = join(root, coadd.fileSetName, 'L0', '1_1.f32');
    mkdirSync(blocker, { recursive: true });
    writeFileSync(join(blocker, 'keep'), '');
    const store = createLevelStore(root);

    await expect(
        buildCoaddLevels(coadd, fakeReader(syntheticAsdf()), store, logger),
    ).rejects.toThrow();
    expect(await store.hasManifest(coadd.fileSetName)).toBe(false);
});

// The first literal float sits past the chunk's 8 framing bytes and its 2 token bytes.
const FIRST_LITERAL = 54 + 10;

test('a block whose bytes differ from its MD5 fails the build and writes no manifest', async () => {
    const store = createLevelStore(tempRoot());
    const file = syntheticAsdf();
    file[Buffer.from(file).indexOf(Buffer.from([0xd3, 0x42, 0x4c, 0x4b])) + FIRST_LITERAL] ^= 1;

    await expect(buildCoaddLevels(coadd, fakeReader(file), store, logger)).rejects.toThrow(
        /MD5 mismatch/,
    );
    expect(await store.hasManifest(coadd.fileSetName)).toBe(false);
});
