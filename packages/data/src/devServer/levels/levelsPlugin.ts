import type { IncomingMessage, ServerResponse } from 'node:http';
import { relative } from 'node:path';
import { promisify } from 'node:util';
import { gzip } from 'node:zlib';
import type { Connect, Logger, Plugin } from 'vite';
import type { LevelRoute } from '../../@types/devServer/LevelRoute';
import type { LevelsPluginOptions } from '../../@types/devServer/LevelsPluginOptions';
import type { RangeReader } from '../../@types/devServer/RangeReader';
import type { CoaddRef } from '../../@types/levels/CoaddRef';
import { buildFinestLevel } from '../../utils/levels/buildFinestLevel';
import { createVisitPlanner } from '../visits/createVisitPlanner';
import { inventoryVisits } from '../visits/inventoryVisits';
import { buildCoaddLevels } from './buildCoaddLevels';
import { createBuildBoard } from './buildBoard';
import { cacheBytes } from './cache/cacheBytes';
import { gitCommonDir } from './cache/gitCommonDir';
import { levelsCacheRoot } from './cache/levelsCacheRoot';
import { createBuildQueue } from './buildQueue';
import { createLimiter } from './createLimiter';
import { createHttpRangeReader } from './httpRangeReader';
import { parseLevelRoute } from './levelRoutes';
import { progressRoute } from './progressRoute';
import {
    BUILD_LIMIT,
    BYTES_PER_GB,
    CACHE_LABEL,
    BUILT_TO_QUERY,
    FINEST_QUERY,
    LEVELS_ROUTE_PREFIX,
    RETRY_AFTER_S,
    VISIT_BUDGET,
} from './levels.constants';
import { createLevelStore } from './levelStore';
import { memoryLine } from './memoryLine';

const gzipAsync = promisify(gzip);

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
 * A chunk, its mask or the edges file as the store holds it, already gzipped: sent whatever
 * `Accept-Encoding` says (every browser takes gzip), never zipped again.
 */
function sendStored(res: ServerResponse, gzipped: Uint8Array): void {
    res.writeHead(200, {
        'Content-Type': 'application/octet-stream',
        'Content-Encoding': 'gzip',
        'Content-Length': gzipped.length,
    });
    res.end(gzipped);
}

/**
 * Serves `/levels/...` from the disk cache and builds a missing coadd in the background: a manifest ask for a cold coadd
 * (or `builtTo` a level it lacks), or a chunk or mask ask for a level a partial set lacks, answers 202 at once and the
 * client polls, so neither a slow build nor a client that hangs up holds or cancels it. A failed build answers each path
 * that asks next 500 with its reason, once (a coadd has several chunk pollers); that path asking again builds again.
 */
function levelsMiddleware(
    root: string,
    reader: RangeReader,
    plannedVisits: (fileSetName: string) => Promise<CoaddRef[]>,
    logger: Logger,
): Connect.NextHandleFunction {
    const store = createLevelStore(root);
    const readOf = { chunk: store.readChunk, mask: store.readMask };
    const board = createBuildBoard();
    const visitBudget = createLimiter(VISIT_BUDGET);
    // Per coadd, the paths its failure has been answered 500 on: the route's bookkeeping, not the board's.
    const answered = new Map<string, Set<string>>();
    // A 500 body or a log line names the cache folder, never its absolute path.
    const reasonOf = (error: unknown) =>
        (error instanceof Error ? error.message : String(error)).replaceAll(root, CACHE_LABEL);
    async function build(coadd: CoaddRef, finestLevel: number) {
        const { fileSetName } = coadd;
        const started = performance.now();
        board.running(fileSetName);
        // A faulted read's siblings still report: once this build settles they must not land on any entry.
        let live = true;
        try {
            // A request that saw no deep enough set just before a build landed it must not start a second.
            // The chunk and manifest routes start one by this same test: were they to differ, a set they
            // disagree on would loop 202 -> done forever.
            const cached = await store.readManifest(fileSetName);
            if (cached && (await store.hasLevel(fileSetName, finestLevel))) {
                board.done(fileSetName);
                return cached;
            }
            const visits = await plannedVisits(fileSetName);
            const manifest = await visitBudget(
                () =>
                    buildCoaddLevels(
                        visits,
                        reader,
                        store,
                        logger,
                        {
                            stage: (stage) => live && board.stage(fileSetName, stage),
                            read: (read, total) => live && board.read(fileSetName, read, total),
                            step: (done, total) => live && board.step(fileSetName, done / total),
                        },
                        finestLevel,
                    ),
                visits.length,
            );
            board.done(fileSetName);
            const seconds = ((performance.now() - started) / 1000).toFixed(1);
            logger.info(`levels: built ${fileSetName} in ${seconds} s, ${memoryLine()}`);
            return manifest;
        } catch (error) {
            const reason = reasonOf(error);
            board.failed(fileSetName, reason);
            logger.error(`levels: ${fileSetName} failed: ${reason}`);
            throw error;
        } finally {
            live = false;
        }
    }
    const queue = createBuildQueue(build, BUILD_LIMIT, board.dropped);

    /** 202 with `Retry-After`: the client polls. */
    function wait(req: IncomingMessage, res: ServerResponse) {
        res.setHeader('Retry-After', RETRY_AFTER_S);
        return send(req, res, 202, 'text/plain', '');
    }

    /** 202 and a build down to `finestLevel`, unless a failure unanswered on `path` goes out 500, once. */
    function coldBuild(
        coadd: CoaddRef,
        finestLevel: number,
        path: string,
        req: IncomingMessage,
        res: ServerResponse,
    ) {
        const { fileSetName } = coadd;
        const known = board.get(fileSetName);
        const told = answered.get(fileSetName) ?? new Set<string>();
        if (known?.phase === 'failed' && !told.has(path)) {
            answered.set(fileSetName, told.add(path));
            return send(req, res, 500, 'text/plain', known.reason ?? '');
        }
        answered.delete(fileSetName);
        board.queued(fileSetName);
        queue.ensure(coadd, finestLevel).catch(() => {}); // the board keeps the reason for the next poll
        return wait(req, res);
    }

    async function answer(
        route: LevelRoute,
        path: string,
        req: IncomingMessage,
        res: ServerResponse,
    ) {
        // A HEAD would open a stream that never ends.
        if (route.kind === 'progress')
            return req.method === 'GET'
                ? progressRoute(req, res, board, store)
                : send(req, res, 405, 'text/plain', '');
        const { fileSetName } = route.coadd;
        if (route.kind === 'manifest') {
            // A build that landed since the failure wins: the reason is stale.
            const manifest = await store.readManifest(fileSetName);
            const query = new URLSearchParams(req.url?.split('?')[1]);
            const builtTo = query.get(BUILT_TO_QUERY);
            const finest = buildFinestLevel(Number(builtTo ?? query.get(FINEST_QUERY)));
            // A partial manifest answers unless asked builtTo a level it lacks, by build()'s own test.
            if (manifest && (builtTo === null || (await store.hasLevel(fileSetName, finest))))
                return send(req, res, 200, 'application/json', JSON.stringify(manifest));
            return coldBuild(route.coadd, finest, path, req, res);
        }
        // Between `write`'s two renames a building coadd's manifest or files are briefly gone: a wait, not an answer.
        if (!(await store.readManifest(fileSetName)))
            return board.building(fileSetName)
                ? wait(req, res)
                : send(req, res, 404, 'text/plain', '');
        // A level a partial set lacks is wanted by a view zoomed in past the preview: build down to it.
        const keyed = route.kind !== 'edges';
        const finest = keyed ? buildFinestLevel(route.key.level) : 0;
        const lacks = keyed && !(await store.hasLevel(fileSetName, route.key.level));
        if (lacks && !(await store.hasLevel(fileSetName, finest)))
            return coldBuild(route.coadd, finest, path, req, res);
        const read = keyed ? readOf[route.kind](route.key) : store.readEdges(fileSetName);
        const bytes = await read.catch((error: NodeJS.ErrnoException) => {
            if (error.code !== 'ENOENT' || !board.building(fileSetName)) throw error;
            return null;
        });
        return bytes ? sendStored(res, bytes) : wait(req, res);
    }

    return (req, res, next) => {
        const pathname = (req.url ?? '').split('?')[0];
        const ours = pathname.startsWith(`/${LEVELS_ROUTE_PREFIX}/`);
        if (!ours || (req.method !== 'GET' && req.method !== 'HEAD')) return next();
        const route = parseLevelRoute(pathname);
        if (!route) return void send(req, res, 400, 'text/plain', 'not a levels path');
        answer(route, pathname, req, res)
            // Once headers are out a 500 cannot follow; a failing 500 itself just drops the socket.
            .catch((error) =>
                res.headersSent
                    ? void res.destroy()
                    : send(req, res, 500, 'text/plain', reasonOf(error)),
            )
            .catch(() => void res.destroy());
    };
}

/**
 * Dev-only `/levels` endpoints over the float pyramid cache in the main checkout's `.data-cache/levels`. Git is
 * asked for that folder only when the dev server starts: `vite build` loads this plugin too, maybe without git.
 */
export function levelsPlugin({
    root: given,
    reader = createHttpRangeReader(),
    planVisits = inventoryVisits,
}: LevelsPluginOptions = {}): Plugin {
    return {
        name: 'roman:levels',
        apply: 'serve',
        configureServer(server) {
            const { logger } = server.config;
            const root = given ?? levelsCacheRoot(gitCommonDir());
            const where = relative(process.cwd(), root);
            cacheBytes(root).then(
                (bytes) =>
                    logger.info(
                        `levels cache: ${(bytes / BYTES_PER_GB).toFixed(1)} GB in ${where}`,
                    ),
                (error) => logger.warn(`levels cache: size of ${where} unknown (${error})`),
            );
            const plannedVisits = createVisitPlanner(planVisits);
            server.middlewares.use(levelsMiddleware(root, reader, plannedVisits, logger));
        },
    };
}
