import type { ServerResponse } from 'node:http';

/** Ends `res` with `status` and an optional body; a dev-server plugin's one way to answer. */
export function reply(res: ServerResponse, status: number, type = 'text/plain', body = '') {
    res.writeHead(status, { 'Content-Type': type }).end(body);
}
