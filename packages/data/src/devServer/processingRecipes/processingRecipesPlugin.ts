import type { IncomingMessage, ServerResponse } from 'node:http';
import { fileURLToPath } from 'node:url';
import type { Connect, Logger, Plugin } from 'vite';
import type { ProcessingRecipesPluginOptions } from '../../@types/devServer/ProcessingRecipesPluginOptions';
import { checkProcessingRecipeBody } from '../../utils/processingRecipes/checkProcessingRecipeBody';
import { createProcessingRecipeFileStore } from './processingRecipeFileStore';
import {
    MAX_BODY_BYTES,
    PROCESSING_RECIPE_ID_PATTERN,
    PROCESSING_RECIPES_ROOT_URL,
    PROCESSING_RECIPES_ROUTE_PREFIX,
} from './processingRecipes.constants';

const reply = (res: ServerResponse, status: number, type = 'text/plain', body = '') =>
    void res.writeHead(status, { 'Content-Type': type }).end(body);

/** The body as text, or null once it passes the cap (returning ends the loop, which destroys the request stream). */
async function readBody(req: IncomingMessage): Promise<string | null> {
    const chunks: Buffer[] = [];
    let size = 0;
    for await (const chunk of req as AsyncIterable<Buffer>) {
        size += chunk.length;
        if (size > MAX_BODY_BYTES) return null;
        chunks.push(chunk);
    }
    return Buffer.concat(chunks).toString('utf8');
}

function processingRecipesMiddleware(root: string, logger: Logger): Connect.NextHandleFunction {
    const store = createProcessingRecipeFileStore(root);
    const listPath = `/${PROCESSING_RECIPES_ROUTE_PREFIX}`;

    async function answer(req: IncomingMessage, res: ServerResponse, pathname: string) {
        if (pathname === listPath && req.method === 'GET') {
            const processingRecipes = await store.list((file, reason) =>
                logger.warn(`processing-recipes: skipped ${file}: ${reason}`),
            );
            return reply(res, 200, 'application/json', JSON.stringify(processingRecipes));
        }
        // Matched still-encoded, so `..%2F` never becomes an id.
        const id = pathname.slice(listPath.length + 1);
        if (req.method !== 'PUT' && req.method !== 'DELETE') return reply(res, 405);
        if (!PROCESSING_RECIPE_ID_PATTERN.test(id))
            return reply(res, 400, 'text/plain', 'bad preset id');
        if (req.method === 'DELETE') {
            await store.remove(id);
            return reply(res, 204);
        }
        const text = await readBody(req);
        if (text === null) return reply(res, 413, 'text/plain', 'body too large');
        const problem = checkProcessingRecipeBody(id, text);
        if (problem) return reply(res, 400, 'text/plain', problem);
        await store.write(id, text);
        reply(res, 204);
    }

    return (req, res, next) => {
        const pathname = (req.url ?? '').split('?')[0];
        if (pathname !== listPath && !pathname.startsWith(`${listPath}/`)) return next();
        answer(req, res, pathname).catch((error) => {
            logger.error(`processing-recipes: ${error instanceof Error ? error.message : error}`);
            // No absolute path in the body; the log keeps the detail.
            if (res.headersSent) res.destroy();
            else reply(res, 500, 'text/plain', 'preset store failed');
        });
    };
}

/** Dev-only `/processing-recipes` endpoints saving user processing recipes as JSON files in `packages/data/processing-recipes/saved`. */
export function processingRecipesPlugin({
    root = fileURLToPath(new URL(PROCESSING_RECIPES_ROOT_URL, import.meta.url)),
}: ProcessingRecipesPluginOptions = {}): Plugin {
    return {
        name: 'roman:processing-recipes',
        apply: 'serve',
        configureServer(server) {
            server.middlewares.use(processingRecipesMiddleware(root, server.config.logger));
        },
    };
}
