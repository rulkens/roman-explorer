import { DEG } from '@roman-explorer/data/skycells.constants';
import type { WcsHeader } from '../../@types/mosaic/WcsHeader';
import { PREVIEW_CORNER_ORDER } from './mosaic.constants';
import type { Vec2 } from '@roman-explorer/shared/@types/math/Vec2';

/**
 * A TAN header laying a `sizePx` square preview over a skycell's `corners` ([ra, dec] deg).
 * CD is a least-squares fit of the four corners, so a skycell that is a slight
 * parallelogram on the sky still lands within a fraction of a pixel. Trig on RA
 * differences only, so a skycell straddling RA 0/360 needs no special case.
 */
export function skycellWcs(corners: Vec2[], sizePx: number): WcsHeader {
    const unit = corners.map(([ra, dec]) => [
        Math.cos(dec * DEG) * Math.cos(ra * DEG),
        Math.cos(dec * DEG) * Math.sin(ra * DEG),
        Math.sin(dec * DEG),
    ]);
    const sum = [0, 1, 2].map((k) => unit.reduce((s, u) => s + u[k], 0));
    const crval1 = (Math.atan2(sum[1], sum[0]) / DEG + 360) % 360;
    const crval2 = Math.atan2(sum[2], Math.hypot(sum[0], sum[1])) / DEG;
    const [a0, d0] = [crval1 * DEG, crval2 * DEG];

    const tangent = ([ra, dec]: Vec2) => {
        const [a, d] = [ra * DEG, dec * DEG];
        const cosc = Math.sin(d0) * Math.sin(d) + Math.cos(d0) * Math.cos(d) * Math.cos(a - a0);
        return [
            (Math.cos(d) * Math.sin(a - a0)) / cosc / DEG,
            (Math.cos(d0) * Math.sin(d) - Math.sin(d0) * Math.cos(d) * Math.cos(a - a0)) /
                cosc /
                DEG,
        ];
    };

    // Solve [xi, eta] = CD * [px, py] over the four corners (normal equations, 2x2).
    const px = PREVIEW_CORNER_ORDER.map(([x, y]) => [(x - 0.5) * sizePx, (y - 0.5) * sizePx]);
    const sky = corners.map(tangent);
    const sxx = px.reduce((s, p) => s + p[0] * p[0], 0);
    const sxy = px.reduce((s, p) => s + p[0] * p[1], 0);
    const syy = px.reduce((s, p) => s + p[1] * p[1], 0);
    const det = sxx * syy - sxy * sxy;
    const row = (axis: 0 | 1): Vec2 => {
        const bx = px.reduce((s, p, i) => s + p[0] * sky[i][axis], 0);
        const by = px.reduce((s, p, i) => s + p[1] * sky[i][axis], 0);
        return [(syy * bx - sxy * by) / det, (sxx * by - sxy * bx) / det];
    };
    const [cd11, cd12] = row(0);
    const [cd21, cd22] = row(1);

    return {
        NAXIS: 2,
        NAXIS1: sizePx,
        NAXIS2: sizePx,
        CTYPE1: 'RA---TAN',
        CTYPE2: 'DEC--TAN',
        CRPIX1: sizePx / 2 + 0.5,
        CRPIX2: sizePx / 2 + 0.5,
        CRVAL1: crval1,
        CRVAL2: crval2,
        CD1_1: cd11,
        CD1_2: cd12,
        CD2_1: cd21,
        CD2_2: cd22,
    };
}
