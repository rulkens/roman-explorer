import { mkdtempSync, readdirSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { gunzipSync } from 'node:zlib';
import { afterEach, expect, test, vi } from 'vitest';
import { buildCoaddLevels } from '../../src/devServer/levels/buildCoaddLevels';
import { createLevelStore } from '../../src/devServer/levels/levelStore';
import { decodeF16Chunk } from '../../src/utils/codec/decodeF16Chunk';
import { decodeF32Chunk } from '../../src/utils/codec/decodeF32Chunk';
import type { BuildReporter } from '../../src/@types/devServer/BuildReporter';
import type { BuildStage } from '../../src/@types/levels/build/BuildStage';
import {
    BUILD_TEST_TIMEOUT_MS,
    coadd,
    coaddUrl,
    fakeReader,
    silentReport,
    syntheticAsdf,
} from './helpers/syntheticCoadd';

// Hoisted with the mock: the committed table every build here reads, empty unless a test sets its gains.
const table = vi.hoisted(() => ({ id: 't', gains: {} as Record<string, number> }));
vi.mock('../../detectorGains.json', () => ({ default: table }));

vi.setConfig({ testTimeout: BUILD_TEST_TIMEOUT_MS });

const gunzipped = (bytes: Uint8Array) => new Uint8Array(gunzipSync(bytes)).buffer;

const logger = { info: () => {}, warn: () => {} };

const roots: string[] = [];
function tempRoot(): string {
    const root = mkdtempSync(join(tmpdir(), 'rx-levels-'));
    roots.push(root);
    return root;
}
afterEach(() => {
    roots.splice(0).forEach((root) => rmSync(root, { recursive: true, force: true }));
    table.gains = {};
});

test('a build writes every chunk, the edges and the manifest', async () => {
    const root = tempRoot();
    const store = createLevelStore(root);
    const manifest = await buildCoaddLevels(
        [coadd],
        fakeReader(syntheticAsdf()),
        store,
        logger,
        silentReport,
    );

    const dir = join(root, coadd.fileSetName);
    const counts = [0, 1, 2, 3, 4, 5].map(
        (k) => readdirSync(join(dir, `L${k}`)).filter((f) => f.endsWith('.f16.gz')).length,
    );
    expect(counts).toEqual([64, 16, 4, 1, 1, 1]);
    expect(readdirSync(dir).sort()).toEqual([
        'L0',
        'L1',
        'L2',
        'L3',
        'L4',
        'L5',
        'edges.f32.gz',
        'manifest.json',
    ]);

    const key = { fileSetName: coadd.fileSetName, level: 5, cx: 0, cy: 0 };
    const top = decodeF16Chunk(gunzipped(await store.readChunk(key)));
    expect([top.width, top.height]).toEqual([152, 152]);
    // Every 32 × 32 block of [1, 2, 3, 4] columns means 2.5 (f16 0x4100); the gutter lies past the core edge.
    const ring = (x: number, y: number) => x === 0 || y === 0 || x === 151 || y === 151;
    top.bits.forEach((bits, i) => {
        const x = i % 152;
        const y = Math.floor(i / 152);
        if (ring(x, y)) expect(bits & 0x7fff).toBeGreaterThan(0x7c00);
        else expect(bits).toBe(0x4100);
    });

    const edges = decodeF32Chunk(gunzipped(await store.readEdges(coadd.fileSetName)));
    expect([edges.width, edges.height]).toEqual([125, 20]);

    expect(manifest.levels).toBe(6);
    expect(manifest.sigma.levels.map((grid) => grid.length)).toEqual([36, 36, 36, 36, 36, 36]);
    expect(manifest.chunkPx).toBe(600);
    expect(manifest.filter).toBe('F158');
    expect(manifest.wcs.crpix).toEqual([-40800.5, 50399.5]);
    expect(await store.readManifest(coadd.fileSetName)).toEqual(manifest);
});

test("a build from a finest level writes only the levels from it up, with the full build's manifest", async () => {
    const full = await buildCoaddLevels(
        [coadd],
        fakeReader(syntheticAsdf()),
        createLevelStore(tempRoot()),
        logger,
        silentReport,
    );
    const root = tempRoot();
    const preview = await buildCoaddLevels(
        [coadd],
        fakeReader(syntheticAsdf()),
        createLevelStore(root),
        logger,
        silentReport,
        3,
    );

    expect(readdirSync(join(root, coadd.fileSetName)).sort()).toEqual([
        'L3',
        'L4',
        'L5',
        'edges.f32.gz',
        'manifest.json',
    ]);
    expect(preview).toEqual(full);
});

// The first literal float sits past the chunk's 8 framing bytes and its 2 token bytes.
const FIRST_LITERAL = 54 + 10;
const BLOCK_MAGIC = Buffer.from([0xd3, 0x42, 0x4c, 0x4b]);

/** Each block's start offset in `file`, found by its magic. */
function blockStarts(file: Uint8Array): number[] {
    const bytes = Buffer.from(file);
    const starts: number[] = [];
    let at = bytes.indexOf(BLOCK_MAGIC);
    while (at >= 0) {
        starts.push(at);
        at = bytes.indexOf(BLOCK_MAGIC, at + 1);
    }
    return starts;
}

test('a block whose bytes differ from its MD5 fails the build and writes no manifest', async () => {
    const store = createLevelStore(tempRoot());
    const file = syntheticAsdf();
    file[Buffer.from(file).indexOf(Buffer.from([0xd3, 0x42, 0x4c, 0x4b])) + FIRST_LITERAL] ^= 1;

    await expect(
        buildCoaddLevels([coadd], fakeReader(file), store, logger, silentReport),
    ).rejects.toThrow(/MD5 mismatch/);
    expect(await store.readManifest(coadd.fileSetName)).toBeNull();
});

/** Records every report, in order. */
function recordingReport() {
    const stages: BuildStage[] = [];
    const reads: [number, number][] = [];
    const report: BuildReporter = {
        stage: (stage) => stages.push(stage),
        read: (read, total) => reads.push([read, total]),
        step: () => {},
    };
    return { report, stages, reads };
}

test('buildCoaddLevels reports every stage in order', async () => {
    const { report, stages } = recordingReport();
    await buildCoaddLevels(
        [coadd],
        fakeReader(syntheticAsdf()),
        createLevelStore(tempRoot()),
        logger,
        report,
    );
    expect(stages).toEqual(['source', 'verify', 'stack', 'mask', 'crop', 'bin']);
});

test('buildCoaddLevels reports reads ending at the block size', async () => {
    const file = syntheticAsdf();
    const { report, reads } = recordingReport();
    await buildCoaddLevels([coadd], fakeReader(file), createLevelStore(tempRoot()), logger, report);
    // Blocks 0 (data) and 2 (context); the last runs to the file end, block index included.
    const [data, weight, context] = blockStarts(file);
    const size = weight - data + file.length - context;
    expect(reads[0]).toEqual([0, size]);
    expect(reads.at(-1)).toEqual([size, size]);
});

const donor = { program: 1020, fileSetName: 'r01020_p_v04003001006001_142p27x59y40_f158' };

test('a two-visit build stacks its visits after the sky match', async () => {
    const root = tempRoot();
    const store = createLevelStore(root);
    // Weights 1 and 3: unmatched, the stack would be (1·1 + 3·3) / 4 = 2.5 (f16 0x4100).
    const reader = fakeReader(syntheticAsdf(1, 1), [[donor, syntheticAsdf(3, 3)]]);
    const manifest = await buildCoaddLevels([coadd, donor], reader, store, logger, silentReport, 5);

    expect(manifest.visits).toEqual([coadd.fileSetName, donor.fileSetName]);
    const key = { fileSetName: coadd.fileSetName, level: 5, cx: 0, cy: 0 };
    const top = decodeF16Chunk(gunzipped(await store.readChunk(key)));
    // Both visits level at 2 (offsets −1 and +1), so the core is 2 (f16 0x4000); the gutter lies past the core edge.
    top.bits.forEach((bits, i) => {
        const [x, y] = [i % 152, Math.floor(i / 152)];
        if (x > 0 && y > 0 && x < 151 && y < 151) expect(bits).toBe(0x4000);
    });
});

test('a one-visit build reads only the science and context blocks', async () => {
    const file = syntheticAsdf();
    const inner = fakeReader(file);
    const ranges: string[] = [];
    const reader = {
        size: inner.size,
        read: (url: string, start: number, end: number, onRead?: (read: number) => void) => {
            ranges.push(`${url === coaddUrl(coadd) ? 'coadd' : url} ${start}-${end}`);
            return inner.read(url, start, end, onRead);
        },
    };
    await buildCoaddLevels([coadd], reader, createLevelStore(tempRoot()), logger, silentReport, 5);
    const [data, weight, context] = blockStarts(file);
    expect(ranges).toEqual([
        `coadd ${file.length - 16384}-${file.length - 1}`,
        `coadd 0-${data - 1}`,
        `coadd ${data}-${weight - 1}`,
        `coadd ${context}-${file.length - 1}`,
    ]);
});

test("a build throws when a visit's WCS differs from the first's, and writes nothing", async () => {
    const store = createLevelStore(tempRoot());
    const shifted = syntheticAsdf(3);
    // The same length, so every block offset holds: the TAN crval moves by 1e-10 degrees.
    const crval = Buffer.from('data: [141.92307692307693');
    const at = Buffer.from(shifted).indexOf(crval);
    expect(at).toBeGreaterThan(0);
    shifted.set(Buffer.from('data: [141.92307692317693'), at);
    const reader = fakeReader(syntheticAsdf(1), [[donor, shifted]]);

    await expect(
        buildCoaddLevels([coadd, donor], reader, store, logger, silentReport, 5),
    ).rejects.toThrow(`visit ${donor.fileSetName} is not on ${coadd.fileSetName}'s grid`);
    expect(await store.readManifest(coadd.fileSetName)).toBeNull();
});

test("a stacked build checks every visit's weight block, though only the stack pass decodes it", async () => {
    const store = createLevelStore(tempRoot());
    const file = syntheticAsdf(3);
    const magic = Buffer.from([0xd3, 0x42, 0x4c, 0x4b]);
    const weightBlock = Buffer.from(file).indexOf(magic, Buffer.from(file).indexOf(magic) + 1);
    file[weightBlock + FIRST_LITERAL] ^= 1;
    const reader = fakeReader(syntheticAsdf(1), [[donor, file]]);

    await expect(
        buildCoaddLevels([coadd, donor], reader, store, logger, silentReport, 5),
    ).rejects.toThrow(/block 1 MD5 mismatch/);
    expect(await store.readManifest(coadd.fileSetName)).toBeNull();
});

/** An input the gain tests name: key `1020/F158/WFI13`. */
const GAINED_MEMBER = 'r0102004003001005001_0001_wfi13_f158_cal.asdf';

test('a build divides each input by its committed gain', async () => {
    table.gains = { '1020/F158/WFI13': 2 };
    const store = createLevelStore(tempRoot());
    const reader = fakeReader(syntheticAsdf(undefined, 1, GAINED_MEMBER));
    const manifest = await buildCoaddLevels([coadd], reader, store, logger, silentReport, 5);

    expect(manifest.gains).toBe('t');
    const key = { fileSetName: coadd.fileSetName, level: 5, cx: 0, cy: 0 };
    const top = decodeF16Chunk(gunzipped(await store.readChunk(key)));
    // The 2.5 of every 32 × 32 block, halved: 1.25 (f16 0x3d00).
    top.bits.forEach((bits, i) => {
        const [x, y] = [i % 152, Math.floor(i / 152)];
        if (x > 0 && y > 0 && x < 151 && y < 151) expect(bits).toBe(0x3d00);
    });
});

test('a build logs the keys its table lacks, once', async () => {
    const lines: string[] = [];
    const heard = { info: (line: string) => lines.push(line), warn: () => {} };
    const reader = fakeReader(syntheticAsdf(1, 1, GAINED_MEMBER), [
        [donor, syntheticAsdf(3, 3, GAINED_MEMBER)],
    ]);
    const store = createLevelStore(tempRoot());
    await buildCoaddLevels([coadd, donor], reader, store, heard, silentReport, 5);

    expect(lines.filter((line) => line.includes('no gain for'))).toEqual([
        `levels: ${coadd.fileSetName} no gain for 1020/F158/WFI13`,
    ]);
});

test('a stacked build divides each visit by its gains before the sky match', async () => {
    table.gains = { '1020/F158/WFI13': 2, '1020/F158/WFI16': 1 };
    const store = createLevelStore(tempRoot());
    const donorMember = 'r0102004003001005001_0001_wfi16_f158_cal.asdf';
    // Science 4 at gain 2 and 2 at gain 1: both 2 once divided, so no offset. Ungained samples would
    // level them at 3 and the weights 1 and 3 would give 2.5; an ungained stack (4 + 3·2) / 4 = 2.5.
    const reader = fakeReader(syntheticAsdf(4, 1, GAINED_MEMBER), [
        [donor, syntheticAsdf(2, 3, donorMember)],
    ]);
    await buildCoaddLevels([coadd, donor], reader, store, logger, silentReport, 5);

    const key = { fileSetName: coadd.fileSetName, level: 5, cx: 0, cy: 0 };
    const top = decodeF16Chunk(gunzipped(await store.readChunk(key)));
    // 2 is f16 0x4000; the gutter lies past the core edge.
    top.bits.forEach((bits, i) => {
        const [x, y] = [i % 152, Math.floor(i / 152)];
        if (x > 0 && y > 0 && x < 151 && y < 151) expect(bits).toBe(0x4000);
    });
});
