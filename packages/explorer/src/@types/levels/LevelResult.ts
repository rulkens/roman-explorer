import type { F16Chunk } from '@roman-explorer/data/@types/levels/F16Chunk';
import type { LevelImage } from '@roman-explorer/data/@types/levels/LevelImage';
import type { LevelManifest } from '@roman-explorer/data/@types/levels/LevelManifest';
import type { LevelRequest } from './LevelRequest';

/** What a finished request hands back to the stream; an aborted one hands back nothing. */
export type LevelResult = { request: LevelRequest } & (
    | { kind: 'manifest'; manifest: LevelManifest }
    | { kind: 'edges'; edges: LevelImage }
    | { kind: 'chunk'; chunk: F16Chunk }
    | { kind: 'failed' }
);
