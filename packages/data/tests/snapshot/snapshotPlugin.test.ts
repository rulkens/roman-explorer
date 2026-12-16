import { existsSync, mkdtempSync, readFileSync, rmSync } from 'node:fs';
import { createServer } from 'node:http';
import type { AddressInfo } from 'node:net';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import type { Connect, ViteDevServer } from 'vite';
import { afterEach, expect, test } from 'vitest';
import { snapshotPlugin } from '../../src/devServer/snapshot/snapshotPlugin';

const cleanups: (() => void)[] = [];
afterEach(() => cleanups.splice(0).forEach((cleanup) => cleanup()));

/** The plugin's middleware alone on a real server at port 0, with a temp folder as the main checkout. */
async function serve() {
    const root = mkdtempSync(join(tmpdir(), 'rx-snapshot-plugin-'));
    let middleware: Connect.NextHandleFunction | undefined;
    const silent = { info() {}, warn() {}, error() {} };
    const configureServer = snapshotPlugin({ root }).configureServer as (
        server: ViteDevServer,
    ) => void;
    configureServer({
        middlewares: { use: (fn: Connect.NextHandleFunction) => (middleware = fn) },
        config: { logger: silent },
    } as unknown as ViteDevServer);
    const server = createServer((req, res) =>
        middleware!(req, res, () => res.writeHead(404).end()),
    );
    await new Promise<void>((resolve) => server.listen(0, '127.0.0.1', resolve));
    cleanups.push(() => {
        server.close();
        rmSync(root, { recursive: true, force: true });
    });
    const { port } = server.address() as AddressInfo;
    const url = `http://127.0.0.1:${port}/snapshot`;
    const put = (body: unknown) =>
        fetch(url, {
            method: 'PUT',
            body: typeof body === 'string' ? body : JSON.stringify(body),
        });
    const file = join(root, '.claude/desk/snapshot.json');
    const written = () => JSON.parse(readFileSync(file, 'utf8'));
    return { url, put, file, written };
}

const snapshot = {
    when: '2026-12-16T12:00:00.000Z',
    camera: { centre: [10, 20], fovDeg: 1, rotationDeg: 0, size: [800, 600], dpr: 2 },
    selection: { stored: { kind: 'none' }, skycells: [], coadds: {} },
    recipe: { current: { id: 'natural' }, source: { id: 'natural', kind: 'preset' } },
    view: {},
    export: {},
    mosaic: {},
};

test('PUT writes the snapshot under .claude/desk, stamped by the server, and answers with that path', async () => {
    const { put, written } = await serve();
    const answer = await put(snapshot);
    expect(answer.status).toBe(200);
    expect(await answer.text()).toBe('.claude/desk/snapshot.json');
    const file = written();
    expect(file).toMatchObject(snapshot);
    expect(file.server.levelManifestVersion).toEqual(expect.any(Number));
});

test('a second PUT overwrites the first', async () => {
    const { put, written } = await serve();
    await put(snapshot);
    await put({ ...snapshot, when: '2026-12-16T13:00:00.000Z' });
    expect(written().when).toBe('2026-12-16T13:00:00.000Z');
});

test('a body that is not a snapshot answers 400 and writes nothing', async () => {
    const { put, file } = await serve();
    const { camera: _camera, ...noCamera } = snapshot;
    for (const body of ['{ nope', '[1]', 'null', noCamera, { ...snapshot, when: 1 }]) {
        const answer = await put(body);
        expect(answer.status).toBe(400);
        expect(await answer.text()).not.toBe('');
    }
    expect(existsSync(file)).toBe(false);
});

test('an oversized body answers 413 and writes nothing', async () => {
    const { put, file } = await serve();
    expect((await put({ ...snapshot, pad: 'x'.repeat(6_000_000) })).status).toBe(413);
    expect(existsSync(file)).toBe(false);
});

test('a method other than PUT answers 405', async () => {
    const { url } = await serve();
    expect((await fetch(url)).status).toBe(405);
    expect((await fetch(url, { method: 'POST', body: '{}' })).status).toBe(405);
});

test('other paths pass through', async () => {
    const { url } = await serve();
    expect((await fetch(`${url}/other`, { method: 'PUT', body: '{}' })).status).toBe(404);
});
