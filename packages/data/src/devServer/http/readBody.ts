import type { IncomingMessage } from 'node:http';

/** The body as text, or null once it passes `maxBytes` (returning ends the loop, which destroys the request stream). */
export async function readBody(req: IncomingMessage, maxBytes: number): Promise<string | null> {
    const chunks: Buffer[] = [];
    let size = 0;
    for await (const chunk of req as AsyncIterable<Buffer>) {
        size += chunk.length;
        if (size > maxBytes) return null;
        chunks.push(chunk);
    }
    return Buffer.concat(chunks).toString('utf8');
}
