import type { Vec3 } from '@roman-explorer/shared/@types/math/Vec3';

export function cssRgb(color: Vec3): string {
    const [r, g, b] = color.map((c) => Math.round(c * 255));
    return `rgb(${r} ${g} ${b})`;
}
