import type { Vec2 } from '@roman-explorer/shared/@types/math/Vec2';

/**
 * Where a coadd's science block sits in its ASDF file on MAST.
 * Block `index` spans bytes `[start, end)` of `url`.
 * `shape` is the decoded image's [rows, cols].
 */
export type SourceBlock = {
    url: string;
    fileSetName: string;
    index: number;
    start: number;
    end: number;
    shape: Vec2;
};
