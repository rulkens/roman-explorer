import { readdir, stat } from 'node:fs/promises';
import type { IncomingMessage, ServerResponse } from 'node:http';
import { join, relative } from 'node:path';
import { fileURLToPath } from 'node:url';
import { promisify } from 'node:util';
import { gzip } from 'node:zlib';
import type { Connect, Logger, Plugin } from 'vite';
import type { LevelRoute } from '../../@types/devServer/LevelRoute';
import type { LevelsPluginOptions } from '../../@types/devServer/LevelsPluginOptions';
import type { RangeReader } from '../../@types/devServer/RangeReader';
import type { CoaddRef } from '../../@types/levels/CoaddRef';
import { buildCoaddLevels } from './buildCoaddLevels';
import { createBuildQueue } from './buildQueue';
import { createHttpRangeReader } from './httpRangeReader';
import { parseLevelRoute } from './levelRoutes';
import {
    BUILD_LIMIT,
    BYTES_PER_GB,
    BYTES_PER_MB,
    CACHE_ROOT_URL,
    LEVELS_ROUTE_PREFIX,
    RETRY_AFTER_S,
} from './levels.constants';
import { createLevelStore } from './levelStore';

const gzipAsync = promisify(gzip);

async function cacheBytes(root: string): Promise<number> {
    const entries = await readdir(root, { recursive: true, withFileTypes: true }).catch(() => []);
    const files = entries.filter((entry) => entry.isFile());
    const sizes = await Promise.all(files.map((f) => stat(join(f.parentPath, f.name))));
    return sizes.reduce((sum, { size }) => sum + size, 0);
}

async function send(
    req: IncomingMessage,
    res: ServerResponse,
    status: number,
    contentType: string,
    body: Uint8Array | string,
): Promise<void> {
    const zipped = String(req.headers['accept-encoding'] ?? '').includes('gzip');
    const bytes = zipped ? await gzipAsync(body) : Buffer.from(body);
    if (zipped) res.setHeader('Content-Encoding', 'gzip');
    res.writeHead(status, {
        'Content-Type': contentType,
        'Content-Length': bytes.length,
        Vary: 'Accept-Encoding',
    });
    res.end(bytes);
}

/**
 * Serves `/levels/...` from the disk cache and builds a missing coadd in the background: the
 * manifest request answers 202 at once and the client polls, so neither a slow build nor a
 * client that hangs up ever holds or cancels it. A failed build answers the next manifest
 * request 500 with its reason, once; the request after that builds again.
 */
function levelsMiddleware(
    root: string,
    reader: RangeReader,
    logger: Logger,
): Connect.NextHandleFunction {
    const store = createLevelStore(root);
    const failures = new Map<string, string>();
    // A request that saw no manifest just before a build landed it must not start a second one.
    async function build(coadd: CoaddRef) {
        const { fileSetName } = coadd;
        if (await store.hasManifest(fileSetName)) return store.readManifest(fileSetName);
        const started = performance.now();
        try {
            const manifest = await buildCoaddLevels(coadd, reader, store);
            const seconds = ((performance.now() - started) / 1000).toFixed(1);
            const rss = (process.memoryUsage.rss() / BYTES_PER_MB).toFixed(0);
            logger.info(`levels: built ${fileSetName} in ${seconds} s, rss ${rss} MB`);
            return manifest;
        } catch (error) {
            const reason = error instanceof Error ? error.message : String(error);
            failures.set(fileSetName, reason);
            logger.error(`levels: ${fileSetName} failed: ${reason}`);
            throw error;
        }
    }
    const queue = createBuildQueue(build, BUILD_LIMIT);

    async function answer(route: LevelRoute, req: IncomingMessage, res: ServerResponse) {
        const { fileSetName } = route.coadd;
        if (route.kind === 'manifest') {
            const reason = failures.get(fileSetName);
            if (reason !== undefined) {
                failures.delete(fileSetName);
                return send(req, res, 500, 'text/plain', reason);
            }
            if (await store.hasManifest(fileSetName)) {
                const manifest = JSON.stringify(await store.readManifest(fileSetName));
                return send(req, res, 200, 'application/json', manifest);
            }
            queue.ensure(route.coadd).catch(() => {}); // `build` keeps the reason for the next poll
            res.setHeader('Retry-After', RETRY_AFTER_S);
            return send(req, res, 202, 'text/plain', '');
        }
        if (!(await store.hasManifest(fileSetName))) return send(req, res, 404, 'text/plain', '');
        const bytes =
            route.kind === 'chunk'
                ? await store.readChunk(route.key)
                : await store.readEdges(fileSetName);
        return send(req, res, 200, 'application/octet-stream', bytes);
    }

    return (req, res, next) => {
        const pathname = (req.url ?? '').split('?')[0];
        const ours = pathname.startsWith(`/${LEVELS_ROUTE_PREFIX}/`);
        if (!ours || (req.method !== 'GET' && req.method !== 'HEAD')) return next();
        const route = parseLevelRoute(pathname);
        if (!route) return void send(req, res, 400, 'text/plain', `not a levels path: ${pathname}`);
        answer(route, req, res).catch((error) => send(req, res, 500, 'text/plain', String(error)));
    };
}

/** Dev-only `/levels` endpoints over the float pyramid cache in `packages/data/cache/levels`. */
export function levelsPlugin({
    root = fileURLToPath(new URL(CACHE_ROOT_URL, import.meta.url)),
    reader = createHttpRangeReader(),
}: LevelsPluginOptions = {}): Plugin {
    return {
        name: 'roman:levels',
        apply: 'serve',
        configureServer(server) {
            const { logger } = server.config;
            cacheBytes(root).then((bytes) => {
                const size = (bytes / BYTES_PER_GB).toFixed(1);
                logger.info(`levels cache: ${size} GB in ${relative(process.cwd(), root)}`);
            });
            server.middlewares.use(levelsMiddleware(root, reader, logger));
        },
    };
}
