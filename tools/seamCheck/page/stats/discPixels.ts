import type { Vec2 } from '@roman-explorer/shared/@types/math/Vec2';

/** Canvas pixel indices whose centres lie within `radius` device px of `centre`. */
export function discPixels(
    [cx, cy]: Vec2,
    radius: number,
    width: number,
    height: number,
): number[] {
    const pixels: number[] = [];
    for (let y = Math.max(0, Math.floor(cy - radius)); y <= Math.min(height - 1, cy + radius); y++)
        for (
            let x = Math.max(0, Math.floor(cx - radius));
            x <= Math.min(width - 1, cx + radius);
            x++
        )
            if (Math.hypot(x + 0.5 - cx, y + 0.5 - cy) <= radius) pixels.push(y * width + x);
    return pixels;
}
