import type { IncomingMessage, ServerResponse } from 'node:http';
import { mkdir, rename, writeFile } from 'node:fs/promises';
import { dirname, join } from 'node:path';
import type { Connect, Logger, Plugin } from 'vite';
import type { SnapshotPluginOptions } from '../../@types/devServer/SnapshotPluginOptions';
import { readBody } from '../http/readBody';
import { reply } from '../http/reply';
import { LEVEL_MANIFEST_VERSION } from '../levels/cache/levelBuild.constants';
import { gitCommonDir } from '../levels/cache/gitCommonDir';
import { gitStamp } from './gitStamp';
import {
    SNAPSHOT_FILE,
    SNAPSHOT_MAX_BODY_BYTES,
    SNAPSHOT_ROUTE,
    SNAPSHOT_TEMP_SUFFIX,
} from './snapshot.constants';
import { checkSnapshotBody } from './utils/checkSnapshotBody';

function snapshotMiddleware(file: string, logger: Logger): Connect.NextHandleFunction {
    async function answer(req: IncomingMessage, res: ServerResponse) {
        if (req.method !== 'PUT') return reply(res, 405);
        const text = await readBody(req, SNAPSHOT_MAX_BODY_BYTES);
        if (text === null) return reply(res, 413, 'text/plain', 'snapshot too large');
        const problem = checkSnapshotBody(text);
        if (problem) return reply(res, 400, 'text/plain', problem);
        const server = { git: await gitStamp(), levelManifestVersion: LEVEL_MANIFEST_VERSION };
        const snapshot = { ...JSON.parse(text), server };
        // Temp file then rename, so Claude never reads half a snapshot.
        await mkdir(dirname(file), { recursive: true });
        await writeFile(`${file}${SNAPSHOT_TEMP_SUFFIX}`, `${JSON.stringify(snapshot, null, 2)}\n`);
        await rename(`${file}${SNAPSHOT_TEMP_SUFFIX}`, file);
        reply(res, 200, 'text/plain', SNAPSHOT_FILE);
    }

    return (req, res, next) => {
        if ((req.url ?? '').split('?')[0] !== SNAPSHOT_ROUTE) return next();
        answer(req, res).catch((error) => {
            logger.error(`snapshot: ${error instanceof Error ? error.message : error}`);
            if (res.headersSent) res.destroy();
            else reply(res, 500, 'text/plain', 'snapshot write failed');
        });
    };
}

/**
 * Dev-only `PUT /snapshot`: writes the explorer's state, stamped with the server's git head and level manifest
 * version, to SNAPSHOT_FILE in the main checkout, for Claude to read. The body never names the path.
 */
export function snapshotPlugin({ root }: SnapshotPluginOptions = {}): Plugin {
    return {
        name: 'roman:snapshot',
        apply: 'serve',
        configureServer(server) {
            // Asked only when the dev server starts: `vite build` loads this plugin too, maybe without git.
            const file = join(root ?? dirname(gitCommonDir()), SNAPSHOT_FILE);
            server.middlewares.use(snapshotMiddleware(file, server.config.logger));
        },
    };
}
