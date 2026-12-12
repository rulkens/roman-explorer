import { mkdirSync, mkdtempSync, readdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { afterEach, expect, test } from 'vitest';
import { buildCoaddLevels } from '../../src/devServer/levels/buildCoaddLevels';
import { createLevelStore } from '../../src/devServer/levels/levelStore';
import { decodeChunk } from '../../src/utils/levels/decodeChunk';
import type { RangeReader } from '../../src/@types/devServer/RangeReader';

const coadd = { program: 1020, fileSetName: 'r01020_p_v04003001005001_142p27x59y40_f158' };
const url = `https://stpubdata.s3.us-east-1.amazonaws.com/roman/public/1020/L3/${coadd.fileSetName}_coadd.asdf`;
const RAW_BYTES = 5000 * 5000 * 4;

/**
 * One lz4 chunk: the floats 1, 2, 3, 4 as literals, then one match at offset 16 for the rest of
 * the 100 MB, so every row repeats [1, 2, 3, 4] and the match length needs ~390 k extension bytes.
 */
function lz4Chunk(): Uint8Array {
    const literals = new Uint8Array(new Float32Array([1, 2, 3, 4]).buffer);
    const extra = RAW_BYTES - literals.length - 4 - 15;
    const block = [0xff, literals.length - 15, ...literals, 16, 0];
    const tail = new Uint8Array(Math.floor(extra / 255) + 1).fill(255);
    tail[tail.length - 1] = extra % 255;
    const frame = new Uint8Array(8 + block.length + tail.length);
    const view = new DataView(frame.buffer);
    view.setUint32(0, frame.length - 4);
    view.setUint32(4, RAW_BYTES, true);
    frame.set(block, 8);
    frame.set(tail, 8 + block.length);
    return frame;
}

/** The fixture's YAML head, one lz4 block (54-byte header), then the block index naming it. */
function syntheticAsdf(): Uint8Array {
    const head = readFileSync(
        new URL('../fixtures/asdf/ngc2862-head-excerpt.yaml', import.meta.url),
    );
    const used = lz4Chunk();
    const header = new Uint8Array(54);
    const view = new DataView(header.buffer);
    header.set([0xd3, 0x42, 0x4c, 0x4b, 0, 48, 0, 0, 0, 0, 0x6c, 0x7a, 0x34, 0]);
    view.setBigUint64(14, BigInt(used.length));
    view.setBigUint64(22, BigInt(used.length));
    view.setBigUint64(30, BigInt(RAW_BYTES));
    const index = new TextEncoder().encode(
        `#ASDF BLOCK INDEX\n%YAML 1.1\n---\n- ${head.length}\n...\n`,
    );
    const file = new Uint8Array(head.length + header.length + used.length + index.length);
    file.set(head, 0);
    file.set(header, head.length);
    file.set(used, head.length + header.length);
    file.set(index, head.length + header.length + used.length);
    return file;
}

/** Serves the file only at the coadd's S3 URL and refuses ranges past either end, as S3 would. */
function fakeReader(file: Uint8Array): RangeReader {
    const check = (at: string) => {
        if (at !== url) throw new Error(`unexpected url ${at}`);
    };
    return {
        size: async (at) => (check(at), file.length),
        read: async (at, start, end) => {
            check(at);
            if (start < 0 || end >= file.length || end < start)
                throw new Error(`bad range ${start}-${end}`);
            return file.subarray(start, end + 1);
        },
    };
}

const toBuffer = (bytes: Uint8Array) =>
    bytes.buffer.slice(bytes.byteOffset, bytes.byteOffset + bytes.byteLength) as ArrayBuffer;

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
    const manifest = await buildCoaddLevels(coadd, fakeReader(syntheticAsdf()), store);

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

    await expect(buildCoaddLevels(coadd, fakeReader(syntheticAsdf()), store)).rejects.toThrow();
    expect(await store.hasManifest(coadd.fileSetName)).toBe(false);
});
