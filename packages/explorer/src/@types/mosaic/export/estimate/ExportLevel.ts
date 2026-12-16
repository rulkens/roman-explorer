import type { Vec2 } from '@roman-explorer/shared/@types/math/Vec2';

/**
 * One pyramid level an export can be taken at, for the level select.
 * `arcsecPerPx` is the picture's pixel scale, `size` its frame in px.
 * `buildsFirst`: the mosaic draws no finer than this level yet, so the export waits for it to be built.
 */
export type ExportLevel = {
    level: number;
    arcsecPerPx: number;
    size: Vec2;
    buildsFirst: boolean;
};
