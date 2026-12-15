import type { Vec4 } from '@roman-explorer/shared/@types/math/Vec4';

/**
 * One layer of a PSB, as its layer record states it.
 * `rect` is top, left, bottom, right in frame px; every channel holds that rect's raw plane.
 * `channels` are channel ids: 0–2 are R, G, B, −1 is transparency.
 * `blend` is a 4-char key (`scrn`, `mul `, `norm`); `clipping` 1 clips it to the layer below; `flags` bit 1 hides it.
 * `extra` holds the tagged blocks written before its `luni` name, by key (e.g. `SoCo`), payload only.
 */
export type PsbLayer = {
    rect: Vec4;
    channels: number[];
    blend: string;
    clipping: number;
    flags: number;
    name: string;
    extra: Record<string, Uint8Array>;
};
