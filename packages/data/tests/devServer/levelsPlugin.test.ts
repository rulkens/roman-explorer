import { existsSync, mkdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { request } from 'node:http';
import type { IncomingHttpHeaders } from 'node:http';
import { join } from 'node:path';
import { gunzipSync } from 'node:zlib';
import { expect, test, vi } from 'vitest';
import { buildCoaddLevels } from '../../src/devServer/levels/buildCoaddLevels';
import { createLevelStore } from '../../src/devServer/levels/levelStore';
import { decodeF16Chunk } from '../../src/utils/codec/decodeF16Chunk';
import { decodeF32Chunk } from '../../src/utils/codec/decodeF32Chunk';
import { decodeMaskChunk } from '../../src/utils/codec/decodeMaskChunk';
import {
    LEVEL_BUILD_FIELDS,
    LEVEL_MANIFEST_VERSION,
} from '../../src/devServer/levels/cache/levelBuild.constants';
import type { RangeReader } from '../../src/@types/devServer/RangeReader';
import { serveLevels } from './helpers/serveLevels';
import { writePreview } from './helpers/writePreview';
import {
    BUILD_TEST_TIMEOUT_MS,
    coadd,
    coaddUrl,
    fakeReader,
    silentReport,
    syntheticAsdf,
} from './helpers/syntheticCoadd';

vi.setConfig({ testTimeout: BUILD_TEST_TIMEOUT_MS });

const base = `/levels/${coadd.program}/${coadd.fileSetName}`;

/** Counts every range read so a test can tell a disk hit from a rebuild. */
function countingReader(inner: RangeReader) {
    const counter = { calls: 0 };
    const reader: RangeReader = {
        size: (url) => (counter.calls++, inner.size(url)),
        read: (url, start, end) => (counter.calls++, inner.read(url, start, end)),
    };
    return { reader, counter };
}

async function until(check: () => Promise<boolean>): Promise<void> {
    for (let tries = 0; tries < 200; tries++) {
        if (await check()) return;
        await new Promise((resolve) => setTimeout(resolve, 50));
    }
    throw new Error('timed out');
}

/** One GET through node:http, which (unlike fetch) hands back the body exactly as sent. */
function rawGet(port: number, path: string) {
    return new Promise<{ headers: IncomingHttpHeaders; body: Buffer }>((resolve, reject) => {
        const req = request({ port, host: '127.0.0.1', path }, (res) => {
            const parts: Buffer[] = [];
            res.on('data', (part: Buffer) => parts.push(part));
            res.on('end', () => resolve({ headers: res.headers, body: Buffer.concat(parts) }));
        });
        req.on('error', reject);
        req.end();
    });
}

const builtManifest = (origin: string) =>
    until(async () => (await fetch(`${origin}${base}/manifest.json`)).status === 200);

test('a cold manifest answers 202, then 200 once built', async () => {
    const { origin } = await serveLevels(fakeReader(syntheticAsdf()));
    expect((await fetch(`${origin}${base}/5/0_0`)).status).toBe(404);
    const cold = await fetch(`${origin}${base}/manifest.json`);
    expect(cold.status).toBe(202);
    expect(cold.headers.get('retry-after')).toBe('2');

    await builtManifest(origin);
    const manifest = await (await fetch(`${origin}${base}/manifest.json`)).json();
    expect(manifest.coadd).toEqual(coadd);
});

test('a cold manifest asked for finest 3 builds L3–L5 only; its L0 chunk then builds the whole pyramid', async () => {
    const { root, origin } = await serveLevels(fakeReader(syntheticAsdf()));
    const asked = `${origin}${base}/manifest.json?finest=3`;
    expect((await fetch(asked)).status).toBe(202);
    await until(async () => (await fetch(asked)).status === 200);
    const dir = join(root, coadd.fileSetName);
    expect(existsSync(join(dir, 'L3'))).toBe(true);
    expect(existsSync(join(dir, 'L2'))).toBe(false);

    expect((await fetch(`${origin}${base}/0/0_0`)).status).toBe(202);
    await until(async () => (await fetch(`${origin}${base}/0/0_0`)).status === 200);
    expect(existsSync(join(dir, 'L0'))).toBe(true);
});

test('a chunk of a level a partial pyramid lacks answers 202, then 200 once the whole pyramid is built', async () => {
    const { root, origin } = await serveLevels(fakeReader(syntheticAsdf()));
    await writePreview(root);
    expect((await fetch(`${origin}${base}/manifest.json`)).status).toBe(200);

    const cold = await fetch(`${origin}${base}/0/0_0`);
    expect(cold.status).toBe(202);
    expect(cold.headers.get('retry-after')).toBe('2');
    await until(async () => (await fetch(`${origin}${base}/0/0_0`)).status === 200);
    const finest = decodeF16Chunk(await (await fetch(`${origin}${base}/0/0_0`)).arrayBuffer());
    // 600 px of core with a 1 px gutter on both sides.
    expect([finest.width, finest.height]).toEqual([602, 602]);
});

// An export waits for every coadd at its level up front: a preview manifest must not answer for L2, or the
// builds start tile by tile and the export drops back to preparing at each new band.
test('a manifest asked builtTo 2 of a preview set answers 202 and builds down, then 200 with L2', async () => {
    const { root, origin } = await serveLevels(fakeReader(syntheticAsdf()));
    await writePreview(root);
    expect((await fetch(`${origin}${base}/manifest.json`)).status).toBe(200);

    const asked = `${origin}${base}/manifest.json?builtTo=2`;
    expect((await fetch(asked)).status).toBe(202);
    await until(async () => (await fetch(asked)).status === 200);
    expect(existsSync(join(root, coadd.fileSetName, 'L2'))).toBe(true);
});

test('a manifest asked builtTo a level the set holds answers at once', async () => {
    const { root, origin } = await serveLevels(fakeReader(syntheticAsdf()));
    await writePreview(root);
    expect((await fetch(`${origin}${base}/manifest.json?builtTo=3`)).status).toBe(200);
});

test('a chunk a partial pyramid holds is served at once, with no read', async () => {
    const { reader, counter } = countingReader(fakeReader(syntheticAsdf()));
    const { root, origin } = await serveLevels(reader);
    await writePreview(root);

    const chunk = await fetch(`${origin}${base}/5/0_0`);
    expect(chunk.status).toBe(200);
    expect(decodeF16Chunk(await chunk.arrayBuffer()).width).toBe(152);
    expect(counter.calls).toBe(0);
});

test('a second request is served from disk with no read', async () => {
    const { reader, counter } = countingReader(fakeReader(syntheticAsdf()));
    const { origin } = await serveLevels(reader);
    await builtManifest(origin);
    const reads = counter.calls;

    expect((await fetch(`${origin}${base}/manifest.json`)).status).toBe(200);
    const chunk = await fetch(`${origin}${base}/5/0_0`);
    expect(chunk.headers.get('content-type')).toBe('application/octet-stream');
    const top = decodeF16Chunk(await chunk.arrayBuffer());
    expect([top.width, top.height]).toEqual([152, 152]);
    expect((await fetch(`${origin}${base}/edges`)).status).toBe(200);
    expect(counter.calls).toBe(reads);
});

test('a chunk and the edges file are served as stored, gzip-encoded, never zipped twice', async () => {
    const { root, port, origin } = await serveLevels(fakeReader(syntheticAsdf()));
    await builtManifest(origin);
    const dir = join(root, coadd.fileSetName);

    const chunk = await rawGet(port, `${base}/5/0_0`);
    const edges = await rawGet(port, `${base}/edges`);
    for (const { headers } of [chunk, edges]) {
        expect(headers['content-encoding']).toBe('gzip');
        expect(headers['content-type']).toBe('application/octet-stream');
    }
    expect(chunk.body.equals(readFileSync(join(dir, 'L5', '0_0.f16.gz')))).toBe(true);
    expect(edges.body.equals(readFileSync(join(dir, 'edges.f32.gz')))).toBe(true);
    expect(decodeF16Chunk(new Uint8Array(gunzipSync(chunk.body)).buffer).width).toBe(152);
    expect(decodeF32Chunk(new Uint8Array(gunzipSync(edges.body)).buffer).width).toBe(125);
});

test("a mask answers with the chunk's RXM1 bytes", async () => {
    const { root, port, origin } = await serveLevels(fakeReader(syntheticAsdf()));
    await writePreview(root);
    const dir = join(root, coadd.fileSetName);

    const held = await rawGet(port, `${base}/5/0_0.mask`);
    expect(held.headers['content-encoding']).toBe('gzip');
    expect(held.body.equals(readFileSync(join(dir, 'L5', '0_0.mask.gz')))).toBe(true);
    const mask = decodeMaskChunk(new Uint8Array(gunzipSync(held.body)).buffer);
    // 150 px of core with a 1 px gutter on both sides; the synthetic coadd has no hole to flag.
    expect([mask.width, mask.height]).toEqual([152, 152]);
    expect(mask.mask.every((bits) => bits === 0)).toBe(true);

    // A level the preview lacks builds, as the chunk route does.
    expect((await fetch(`${origin}${base}/0/0_0.mask`)).status).toBe(202);
    await until(async () => (await fetch(`${origin}${base}/0/0_0.mask`)).status === 200);
    expect(existsSync(join(dir, 'L0', '0_0.mask.gz'))).toBe(true);
});

test('an aborted request still finishes its build', async () => {
    let started!: () => void;
    let release!: () => void;
    const reading = new Promise<void>((resolve) => (started = resolve));
    const gate = new Promise<void>((resolve) => (release = resolve));
    const inner = fakeReader(syntheticAsdf());
    const gated: RangeReader = {
        size: async (url) => (started(), await gate, inner.size(url)),
        read: inner.read,
    };
    const { root, port } = await serveLevels(gated);

    const client = request({ port, host: '127.0.0.1', path: `${base}/manifest.json` });
    client.on('error', () => {});
    client.end();
    await reading;
    client.destroy();
    release();

    const store = createLevelStore(root);
    await until(async () => (await store.readManifest(coadd.fileSetName)) !== null);
});

test('a path outside the patterns answers 400', async () => {
    const { origin } = await serveLevels(fakeReader(syntheticAsdf()));
    expect((await fetch(`${origin}/levels/1020/..%2F..%2Fetc/manifest.json`)).status).toBe(400);
});

test('a corrupt cache answers 500 with a reason that names no cache path', async () => {
    const { root, origin } = await serveLevels(fakeReader(syntheticAsdf()));
    mkdirSync(join(root, coadd.fileSetName));
    writeFileSync(join(root, coadd.fileSetName, 'manifest.json'), '{ not json');

    const manifest = await fetch(`${origin}${base}/manifest.json`);
    expect(manifest.status).toBe(500);
    expect(await manifest.text()).toMatch(/json/i);
    // A current manifest and its L0 folder but no chunk, so the read fails with an fs error naming its path.
    writeFileSync(
        join(root, coadd.fileSetName, 'manifest.json'),
        JSON.stringify(LEVEL_BUILD_FIELDS),
    );
    mkdirSync(join(root, coadd.fileSetName, 'L0'));
    const chunk = await fetch(`${origin}${base}/0/0_0`);
    expect(chunk.status).toBe(500);
    const reason = await chunk.text();
    expect(reason).toMatch(/ENOENT/);
    expect(reason).not.toContain(root);
});

test('a version-2 manifest on disk counts as absent and rebuilds', async () => {
    const { root, origin } = await serveLevels(fakeReader(syntheticAsdf()));
    mkdirSync(join(root, coadd.fileSetName));
    writeFileSync(join(root, coadd.fileSetName, 'manifest.json'), JSON.stringify({ version: 2 }));

    expect((await fetch(`${origin}${base}/manifest.json`)).status).toBe(202);
    await builtManifest(origin);
    expect((await (await fetch(`${origin}${base}/manifest.json`)).json()).version).toBe(
        LEVEL_MANIFEST_VERSION,
    );
});

test('a failure is not reported once the coadd has been built since', async () => {
    let failed!: () => void;
    const failing = new Promise<void>((resolve) => (failed = resolve));
    const broken: RangeReader = {
        size: async () => (failed(), Promise.reject(new Error('S3 is down'))),
        read: async () => new Uint8Array(),
    };
    const { root, origin } = await serveLevels(broken);
    expect((await fetch(`${origin}${base}/manifest.json`)).status).toBe(202);
    await failing;
    const quiet = { info() {}, warn() {} };
    await buildCoaddLevels(
        [coadd],
        fakeReader(syntheticAsdf()),
        createLevelStore(root),
        quiet,
        silentReport,
    );

    expect((await fetch(`${origin}${base}/manifest.json`)).status).toBe(200);
});

test('a failed build answers 500 once, then the next request builds again', async () => {
    const inner = fakeReader(syntheticAsdf());
    let failures = 1;
    const flaky: RangeReader = {
        size: async (url) =>
            failures-- > 0 ? Promise.reject(new Error('S3 is down')) : inner.size(url),
        read: inner.read,
    };
    const { origin } = await serveLevels(flaky);
    expect((await fetch(`${origin}${base}/manifest.json`)).status).toBe(202);
    let failed: Response | undefined;
    await until(
        async () => (failed = await fetch(`${origin}${base}/manifest.json`)).status !== 202,
    );
    expect(failed!.status).toBe(500);
    expect(await failed!.text()).toBe('S3 is down');

    expect((await fetch(`${origin}${base}/manifest.json`)).status).toBe(202);
    await builtManifest(origin);
});

test('a failed build answers every waiting chunk 500, and only a repeated request builds again', async () => {
    let builds = 0;
    let release!: () => void;
    const gate = new Promise<void>((resolve) => (release = resolve));
    // Held until every poller has its 202, so the failure lands while all four wait.
    const broken: RangeReader = {
        size: async () => (builds++, await gate, Promise.reject(new Error('S3 is down'))),
        read: async () => new Uint8Array(),
    };
    const { root, origin } = await serveLevels(broken);
    await writePreview(root);
    // The chunk route's pollers on one coadd: four pieces of the levels the preview lacks.
    const paths = ['0/0_0', '0/1_0', '1/0_0', '2/0_0'].map((p) => `${origin}${base}/${p}`);
    for (const path of paths) expect((await fetch(path)).status).toBe(202);
    release();

    let first: Response | undefined;
    await until(async () => (first = await fetch(paths[0])).status !== 202);
    expect(first!.status).toBe(500);
    for (const path of paths.slice(1)) expect((await fetch(path)).status).toBe(500);
    expect(builds).toBe(1);

    expect((await fetch(paths[0])).status).toBe(202);
    await until(async () => builds === 2);
});

test('a piece missing while its coadd builds answers 202, as in the swap between two renames', async () => {
    let release!: () => void;
    const gate = new Promise<void>((resolve) => (release = resolve));
    const inner = fakeReader(syntheticAsdf());
    const gated: RangeReader = {
        size: async (url) => (await gate, inner.size(url)),
        read: inner.read,
    };
    const { root, origin } = await serveLevels(gated);
    await writePreview(root);
    expect((await fetch(`${origin}${base}/0/0_0`)).status).toBe(202);
    const dir = join(root, coadd.fileSetName);

    rmSync(join(dir, 'L5', '0_0.f16.gz'));
    expect((await fetch(`${origin}${base}/5/0_0`)).status).toBe(202);
    rmSync(join(dir, 'manifest.json'));
    expect((await fetch(`${origin}${base}/5/0_0`)).status).toBe(202);
    expect((await fetch(`${origin}${base}/edges`)).status).toBe(202);
    release();
    await until(async () => (await fetch(`${origin}${base}/5/0_0`)).status === 200);
});

test('a whole set missing a coarser level answers 500 and starts no build', async () => {
    const { reader, counter } = countingReader(fakeReader(syntheticAsdf()));
    const { root, origin } = await serveLevels(reader);
    await builtManifest(origin);
    const reads = counter.calls;
    rmSync(join(root, coadd.fileSetName, 'L1'), { recursive: true });

    expect((await fetch(`${origin}${base}/1/0_0`)).status).toBe(500);
    expect(counter.calls).toBe(reads);
});

test("a deeper level of a stacked preview builds from the plan's visits, reading each one", async () => {
    const donor = { program: 1083, fileSetName: 'r01083_p_v04003001006001_142p27x59y40_f158' };
    const inner = fakeReader(syntheticAsdf(1), [[donor, syntheticAsdf(3)]]);
    const urls = new Set<string>();
    const reader: RangeReader = {
        size: (url) => (urls.add(url), inner.size(url)),
        read: inner.read,
    };
    const { root, origin } = await serveLevels(
        reader,
        new Map([[coadd.fileSetName, [coadd, donor]]]),
    );
    const quiet = { info() {}, warn() {} };
    await buildCoaddLevels([coadd, donor], reader, createLevelStore(root), quiet, silentReport, 3);
    urls.clear();

    expect((await fetch(`${origin}${base}/0/0_0`)).status).toBe(202);
    await until(async () => (await fetch(`${origin}${base}/0/0_0`)).status === 200);
    expect(urls).toEqual(new Set([coaddUrl(coadd), coaddUrl(donor)]));
    const manifest = await (await fetch(`${origin}${base}/manifest.json`)).json();
    expect(manifest.visits).toEqual([coadd.fileSetName, donor.fileSetName]);
});

test('a stale stacked set rebuilds from the visit rule, not from its coadd alone', async () => {
    const donor = { program: 1083, fileSetName: 'r01083_p_v04003001006001_142p27x59y40_f158' };
    const reader = fakeReader(syntheticAsdf(1), [[donor, syntheticAsdf(3)]]);
    const { root, origin } = await serveLevels(
        reader,
        new Map([[coadd.fileSetName, [coadd, donor]]]),
    );
    // A stacked set from before a build-field change: readManifest calls it absent.
    mkdirSync(join(root, coadd.fileSetName));
    writeFileSync(
        join(root, coadd.fileSetName, 'manifest.json'),
        JSON.stringify({
            ...LEVEL_BUILD_FIELDS,
            chunkPx: LEVEL_BUILD_FIELDS.chunkPx + 1,
            visits: [coadd.fileSetName, donor.fileSetName],
        }),
    );

    expect((await fetch(`${origin}${base}/manifest.json`)).status).toBe(202);
    await builtManifest(origin);
    const manifest = await (await fetch(`${origin}${base}/manifest.json`)).json();
    expect(manifest.visits).toEqual([coadd.fileSetName, donor.fileSetName]);
});

test('an on-demand build of a coadd the plan lacks fails and writes no manifest', async () => {
    const { root, origin } = await serveLevels(fakeReader(syntheticAsdf()), new Map());
    expect((await fetch(`${origin}${base}/manifest.json`)).status).toBe(202);
    let failed: Response | undefined;
    await until(
        async () => (failed = await fetch(`${origin}${base}/manifest.json`)).status !== 202,
    );
    expect(failed!.status).toBe(500);
    expect(await failed!.text()).toBe(`levels: ${coadd.fileSetName} is not in the visit plan`);
    expect(existsSync(join(root, coadd.fileSetName, 'manifest.json'))).toBe(false);
});
