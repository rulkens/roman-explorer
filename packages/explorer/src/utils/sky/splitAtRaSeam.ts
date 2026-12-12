import type { Vec2 } from '@roman-explorer/shared/@types/math/Vec2';

type Point = Vec2;

/**
 * Re-expresses a polyline of [ra, dec] degrees (RA in any range) with RA in 0..360, cut where it
 * crosses RA 0/360 so no segment is drawn the long way round the sky. Each cut ends exactly on
 * the seam, with the declination interpolated there, and the next piece starts on the far edge.
 */
export function splitAtRaSeam(line: Point[]): Point[][] {
    const wrap = (ra: number) => ((ra % 360) + 360) % 360;
    const pieces: Point[][] = [];
    let piece: Point[] = [];
    let prev: Point | null = null;
    for (const [rawRa, dec] of line) {
        const ra = wrap(rawRa);
        if (prev && Math.abs(ra - prev[0]) > 180) {
            // Unwrap the new point next to the previous one to find where the seam sits between them.
            const goingEast = ra < prev[0];
            const unwrapped = goingEast ? ra + 360 : ra - 360;
            const seam = goingEast ? 360 : 0;
            const t = (seam - prev[0]) / (unwrapped - prev[0]);
            const seamDec = prev[1] + t * (dec - prev[1]);
            piece.push([seam, seamDec]);
            pieces.push(piece);
            piece = [[360 - seam, seamDec]];
        }
        piece.push([ra, dec]);
        prev = [ra, dec];
    }
    if (piece.length > 0) pieces.push(piece);
    return pieces;
}
