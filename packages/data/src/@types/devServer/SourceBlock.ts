import type { Vec2 } from '@roman-explorer/shared/@types/math/Vec2';

/** Where a coadd's science block sits: block `index` spans bytes `[start, end)` of `url`. */
export type SourceBlock = {
    url: string;
    fileSetName: string;
    index: number;
    start: number;
    end: number;
    shape: Vec2;
};
