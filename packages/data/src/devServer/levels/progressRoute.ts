import type { IncomingMessage, ServerResponse } from 'node:http';
import type { BuildBoard } from '../../@types/devServer/BuildBoard';
import type { LevelStore } from '../../@types/devServer/LevelStore';
import type { CoaddBuild } from '../../@types/levels/build/CoaddBuild';
import {
    FILE_SET_PATTERN,
    IDLE_BUILD,
    MAX_PROGRESS_COADDS,
    PROGRESS_EVENT,
    PROGRESS_KEEPALIVE_MS,
    PROGRESS_QUERY,
    PROGRESS_SEPARATOR,
    PROGRESS_THROTTLE_MS,
} from './levels.constants';

/** The query's coadds, deduped, or null when one fails `FILE_SET_PATTERN` or the count is out of bounds. */
function watchedCoadds(url: string): Set<string> | null {
    const query = new URLSearchParams(url.split('?')[1] ?? '').get(PROGRESS_QUERY) ?? '';
    const names = new Set(query.split(PROGRESS_SEPARATOR));
    const valid = [...names].every((name) => FILE_SET_PATTERN.test(name));
    return valid && names.size <= MAX_PROGRESS_COADDS ? names : null;
}

/** Everything but the byte counts is the same, so the change may wait for the throttle. */
function onlyRead(sent: CoaddBuild | undefined, next: CoaddBuild): boolean {
    return sent?.phase === next.phase && sent.stage === next.stage && sent.reason === next.reason;
}

/**
 * Streams the builds of the query's coadds as server-sent events (`levels.constants`, progress block).
 * The snapshot is sent in the same tick as the board subscription, so no change falls between them.
 * The stream only observes: builds start from manifest and chunk requests.
 */
export async function progressRoute(
    req: IncomingMessage,
    res: ServerResponse,
    board: BuildBoard,
    store: LevelStore,
): Promise<void> {
    const names = watchedCoadds(req.url ?? '');
    if (!names) {
        res.writeHead(400, { 'Content-Type': 'text/plain' });
        return void res.end('progress wants coadds=<fileSetName>,…');
    }
    // A client that hangs up during the manifest reads must not leave a subscription behind.
    let gone = false;
    res.on('close', () => (gone = true));
    // A corrupt manifest is the manifest route's to report; here it is just not built.
    const cached = await Promise.all(
        [...names].map((name) => store.readManifest(name).catch(() => null)),
    );
    if (gone) return;
    const sent = new Map<string, CoaddBuild>();
    const waiting = new Map<string, NodeJS.Timeout>();
    function send(build: CoaddBuild) {
        sent.set(build.fileSetName, build);
        res.write(`event: ${PROGRESS_EVENT}\ndata: ${JSON.stringify(build)}\n\n`);
    }
    function changed(build: CoaddBuild) {
        const { fileSetName } = build;
        if (!names?.has(fileSetName)) return;
        if (onlyRead(sent.get(fileSetName), build)) {
            if (waiting.has(fileSetName)) return;
            // Sends what the board holds when it fires, so the latest counts go out.
            const timer = setTimeout(() => {
                waiting.delete(fileSetName);
                send(board.get(fileSetName) ?? build);
            }, PROGRESS_THROTTLE_MS);
            return void waiting.set(fileSetName, timer);
        }
        // The whole entry goes out now, so a pending read has nothing left to say.
        clearTimeout(waiting.get(fileSetName));
        waiting.delete(fileSetName);
        send(build);
    }

    res.writeHead(200, {
        'Content-Type': 'text/event-stream',
        'Cache-Control': 'no-cache',
        Connection: 'keep-alive',
    });
    // A build under way wins over a manifest on disk: a partial set filling in is not done.
    [...names].forEach((fileSetName, i) => {
        const known = board.get(fileSetName);
        const building = known?.phase === 'queued' || known?.phase === 'running';
        if (building || !cached[i]) send(known ?? { fileSetName, ...IDLE_BUILD });
        else send({ fileSetName, ...IDLE_BUILD, phase: 'done' });
    });
    const unsubscribe = board.subscribe(changed);
    const keepalive = setInterval(() => res.write(': keepalive\n\n'), PROGRESS_KEEPALIVE_MS);
    res.on('close', () => {
        unsubscribe();
        clearInterval(keepalive);
        waiting.forEach((timer) => clearTimeout(timer));
    });
}
