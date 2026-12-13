import type { LevelChunk } from '@roman-explorer/data/@types/levels/LevelChunk';
import type { LevelImage } from '@roman-explorer/data/@types/levels/LevelImage';
import type { LevelManifest } from '@roman-explorer/data/@types/levels/LevelManifest';
import type { LevelRequest } from './LevelRequest';

/**
 * What a finished level request hands back to the stream, beside the request it answers.
 * `failed` stands for any rejected fetch; the server's reason is not kept.
 * An aborted request hands back nothing.
 */
export type LevelResult = { request: LevelRequest } & (
    | { kind: 'manifest'; manifest: LevelManifest }
    | { kind: 'edges'; edges: LevelImage }
    | { kind: 'chunk'; chunk: LevelChunk }
    | { kind: 'failed' }
);
