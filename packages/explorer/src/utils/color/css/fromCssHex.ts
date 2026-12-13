import type { Vec3 } from '@roman-explorer/shared/@types/math/Vec3';

/** `#rrggbb` (what `<input type="color">` gives) as sRGB 0–1. */
export function fromCssHex(hex: string): Vec3 {
    const channel = (at: number) => parseInt(hex.slice(at, at + 2), 16) / 255;
    return [channel(1), channel(3), channel(5)];
}
