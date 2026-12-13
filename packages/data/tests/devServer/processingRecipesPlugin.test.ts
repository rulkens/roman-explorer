import { mkdtempSync, readdirSync, rmSync, writeFileSync } from 'node:fs';
import { createServer, request } from 'node:http';
import type { AddressInfo } from 'node:net';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import type { Connect, ViteDevServer } from 'vite';
import { afterEach, expect, test } from 'vitest';
import { processingRecipesPlugin } from '../../src/devServer/processingRecipes/processingRecipesPlugin';

const cleanups: (() => void)[] = [];
afterEach(() => cleanups.splice(0).forEach((cleanup) => cleanup()));

/** The plugin's middleware alone on a real server at port 0, saving into a fresh temp dir. */
async function serve() {
    const root = join(mkdtempSync(join(tmpdir(), 'rx-processing-recipes-plugin-')), 'saved');
    let middleware: Connect.NextHandleFunction | undefined;
    const silent = { info() {}, warn() {}, error() {} };
    const configureServer = processingRecipesPlugin({ root }).configureServer as (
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
        rmSync(join(root, '..'), { recursive: true, force: true });
    });
    const { port } = server.address() as AddressInfo;
    const origin = `http://127.0.0.1:${port}`;
    const put = (id: string, body: unknown) =>
        fetch(`${origin}/processing-recipes/${id}`, {
            method: 'PUT',
            body: typeof body === 'string' ? body : JSON.stringify(body),
        });
    const files = () => {
        try {
            return readdirSync(root);
        } catch {
            return [];
        }
    };
    return { root, origin, put, files };
}

const processingRecipe = { id: 'warm-glow', version: 1, name: 'Warm glow' };

test('PUT then GET returns the processing recipe', async () => {
    const { origin, put } = await serve();
    expect((await put('warm-glow', processingRecipe)).status).toBe(204);
    const listed = await fetch(`${origin}/processing-recipes`);
    expect(listed.status).toBe(200);
    expect(await listed.json()).toEqual([processingRecipe]);
});

test('DELETE removes it, and answers 204 when absent', async () => {
    const { origin, put } = await serve();
    await put('warm-glow', processingRecipe);
    expect(
        (await fetch(`${origin}/processing-recipes/warm-glow`, { method: 'DELETE' })).status,
    ).toBe(204);
    expect(await (await fetch(`${origin}/processing-recipes`)).json()).toEqual([]);
    expect(
        (await fetch(`${origin}/processing-recipes/warm-glow`, { method: 'DELETE' })).status,
    ).toBe(204);
});

test('an id with ../ or uppercase answers 400 and writes nothing', async () => {
    const { origin, put, files } = await serve();
    for (const id of ['..%2Fescape', 'Warm', 'a.b', 'x'.repeat(65)]) {
        expect((await put(id, { ...processingRecipe, id })).status).toBe(400);
        expect(
            (await fetch(`${origin}/processing-recipes/${id}`, { method: 'DELETE' })).status,
        ).toBe(400);
    }
    // fetch would normalise a bare `..` away, so send it raw.
    const raw = await new Promise<number>((resolve) =>
        request(
            {
                host: '127.0.0.1',
                port: new URL(origin).port,
                method: 'PUT',
                path: '/processing-recipes/..',
            },
            (res) => resolve(res.statusCode!),
        ).end('{}'),
    );
    expect(raw).toBe(400);
    expect(files()).toEqual([]);
});

test('a body that is not a processing recipe object answers 400', async () => {
    const { put, files } = await serve();
    expect((await put('warm-glow', { ...processingRecipe, id: 'other' })).status).toBe(400);
    expect((await put('warm-glow', { id: 'warm-glow', version: '1' })).status).toBe(400);
    expect((await put('warm-glow', '[1]')).status).toBe(400);
    expect((await put('warm-glow', '{ nope')).status).toBe(400);
    expect(files()).toEqual([]);
});

test('an oversized body answers 413 and writes nothing', async () => {
    const { put, files } = await serve();
    const big = { ...processingRecipe, pad: 'x'.repeat(2_000_000) };
    expect((await put('warm-glow', big)).status).toBe(413);
    expect(files()).toEqual([]);
});

test('an unparseable file is skipped from the list', async () => {
    const { origin, put, root } = await serve();
    await put('warm-glow', processingRecipe);
    writeFileSync(join(root, 'broken.json'), '{ nope');
    expect(await (await fetch(`${origin}/processing-recipes`)).json()).toEqual([processingRecipe]);
});
