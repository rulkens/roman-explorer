import type { Vec3 } from '@roman-explorer/shared/@types/math/Vec3';

/** sRGB 0–1 as `#rrggbb`, the only value format `<input type="color">` reads. */
export function cssHex(color: Vec3): string {
    const hex = color.map((c) =>
        Math.round(Math.min(1, Math.max(0, c)) * 255)
            .toString(16)
            .padStart(2, '0'),
    );
    return `#${hex.join('')}`;
}
