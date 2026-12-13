import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { createServer, request } from 'node:http';
import type { Server } from 'node:http';
import type { AddressInfo } from 'node:net';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import type { Connect, ViteDevServer } from 'vite';
import { afterEach, expect, test } from 'vitest';
import { buildCoaddLevels } from '../../src/devServer/levels/buildCoaddLevels';
import { createLevelStore } from '../../src/devServer/levels/levelStore';
import { levelsPlugin } from '../../src/devServer/levels/levelsPlugin';
import { decodeChunk } from '../../src/utils/levels/decodeChunk';
import {
    LEVEL_BUILD_FIELDS,
    LEVEL_MANIFEST_VERSION,
} from '../../src/utils/levels/levels.constants';
import type { RangeReader } from '../../src/@types/devServer/RangeReader';
import { coadd, fakeReader, syntheticAsdf } from './syntheticCoadd';

const base = `/levels/${coadd.program}/${coadd.fileSetName}`;
const cleanups: (() => void)[] = [];
afterEach(() => cleanups.splice(0).forEach((cleanup) => cleanup()));

/** The plugin's middleware alone on a real server at port 0, caching into a fresh temp dir. */
async function serve(reader: RangeReader) {
    const root = mkdtempSync(join(tmpdir(), 'rx-levels-plugin-'));
    let middleware: Connect.NextHandleFunction | undefined;
    const silent = { info() {}, warn() {}, error() {} };
    const configureServer = levelsPlugin({ root, reader }).configureServer as (
        server: ViteDevServer,
    ) => void;
    configureServer({
        middlewares: { use: (fn: Connect.NextHandleFunction) => (middleware = fn) },
        config: { logger: silent },
    } as unknown as ViteDevServer);
    const server: Server = createServer((req, res) =>
        middleware!(req, res, () => res.writeHead(404).end()),
    );
    await new Promise<void>((resolve) => server.listen(0, '127.0.0.1', resolve));
    cleanups.push(() => {
        server.close();
        rmSync(root, { recursive: true, force: true });
    });
    const { port } = server.address() as AddressInfo;
    return { root, port, origin: `http://127.0.0.1:${port}` };
}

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

const builtManifest = (origin: string) =>
    until(async () => (await fetch(`${origin}${base}/manifest.json`)).status === 200);

test('a cold manifest answers 202, then 200 once built', async () => {
    const { origin } = await serve(fakeReader(syntheticAsdf()));
    const cold = await fetch(`${origin}${base}/manifest.json`);
    expect(cold.status).toBe(202);
    expect(cold.headers.get('retry-after')).toBe('2');
    expect((await fetch(`${origin}${base}/5/0_0`)).status).toBe(404);

    await builtManifest(origin);
    const manifest = await (await fetch(`${origin}${base}/manifest.json`)).json();
    expect(manifest.coadd).toEqual(coadd);
});

test('a second request is served from disk with no read', async () => {
    const { reader, counter } = countingReader(fakeReader(syntheticAsdf()));
    const { origin } = await serve(reader);
    await builtManifest(origin);
    const reads = counter.calls;

    expect((await fetch(`${origin}${base}/manifest.json`)).status).toBe(200);
    const chunk = await fetch(`${origin}${base}/5/0_0`, { headers: { 'accept-encoding': 'gzip' } });
    expect(chunk.headers.get('content-type')).toBe('application/octet-stream');
    const top = decodeChunk(await chunk.arrayBuffer());
    expect([top.width, top.height]).toEqual([152, 152]);
    expect((await fetch(`${origin}${base}/edges`)).status).toBe(200);
    expect(counter.calls).toBe(reads);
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
    const { root, port } = await serve(gated);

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
    const { origin } = await serve(fakeReader(syntheticAsdf()));
    expect((await fetch(`${origin}/levels/1020/..%2F..%2Fetc/manifest.json`)).status).toBe(400);
});

test('a corrupt cache answers 500 with a reason that names no cache path', async () => {
    const { root, origin } = await serve(fakeReader(syntheticAsdf()));
    mkdirSync(join(root, coadd.fileSetName));
    writeFileSync(join(root, coadd.fileSetName, 'manifest.json'), '{ not json');

    const manifest = await fetch(`${origin}${base}/manifest.json`);
    expect(manifest.status).toBe(500);
    expect(await manifest.text()).toMatch(/json/i);
    // A current manifest but no chunk, so the read fails with an fs error naming its path.
    writeFileSync(
        join(root, coadd.fileSetName, 'manifest.json'),
        JSON.stringify(LEVEL_BUILD_FIELDS),
    );
    const chunk = await fetch(`${origin}${base}/0/0_0`);
    expect(chunk.status).toBe(500);
    const reason = await chunk.text();
    expect(reason).toMatch(/ENOENT/);
    expect(reason).not.toContain(root);
});

test('a version-2 manifest on disk counts as absent and rebuilds', async () => {
    const { root, origin } = await serve(fakeReader(syntheticAsdf()));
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
    const { root, origin } = await serve(broken);
    expect((await fetch(`${origin}${base}/manifest.json`)).status).toBe(202);
    await failing;
    const quiet = { info() {}, warn() {} };
    await buildCoaddLevels(coadd, fakeReader(syntheticAsdf()), createLevelStore(root), quiet);

    expect((await fetch(`${origin}${base}/manifest.json`)).status).toBe(200);
});
