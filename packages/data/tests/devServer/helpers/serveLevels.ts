/** Test-only: the levels plugin's middleware alone on a real server at port 0, caching into a fresh temp dir. */
import { mkdtempSync, rmSync } from 'node:fs';
import { createServer } from 'node:http';
import type { AddressInfo } from 'node:net';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import type { Connect, ViteDevServer } from 'vite';
import { onTestFinished } from 'vitest';
import type { RangeReader } from '../../../src/@types/devServer/RangeReader';
import { levelsPlugin } from '../../../src/devServer/levels/levelsPlugin';

/** Closes the server (open progress streams included) and removes the cache when the test ends. */
export async function serveLevels(reader: RangeReader) {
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
    const server = createServer((req, res) =>
        middleware!(req, res, () => res.writeHead(404).end()),
    );
    await new Promise<void>((resolve) => server.listen(0, '127.0.0.1', resolve));
    onTestFinished(() => {
        server.closeAllConnections();
        server.close();
        rmSync(root, { recursive: true, force: true });
    });
    const { port } = server.address() as AddressInfo;
    return { root, port, origin: `http://127.0.0.1:${port}` };
}
