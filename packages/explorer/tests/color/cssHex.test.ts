import { describe, expect, it } from 'vitest';
import type { Vec3 } from '@roman-explorer/shared/@types/math/Vec3';
import { cssHex } from '../../src/utils/color/css/cssHex';
import { fromCssHex } from '../../src/utils/color/css/fromCssHex';

describe('cssHex', () => {
    it('writes each channel as two lowercase hex digits', () => {
        expect(cssHex([1, 0.5, 0])).toBe('#ff8000');
    });

    it('clamps out-of-range channels so the colour input accepts the value', () => {
        expect(cssHex([1.2, -0.1, 0.04])).toBe('#ff000a');
    });

    it('round-trips every hex a colour input can give', () => {
        const hexes = ['#000000', '#ffffff', '#0a7fe3', '#ff8000', '#123456'];
        for (const hex of hexes) expect(cssHex(fromCssHex(hex))).toBe(hex);
    });

    it('round-trips a colour to within half a step of 1/255', () => {
        const color: Vec3 = [0.3, 0.62, 0.91];
        fromCssHex(cssHex(color)).forEach((c, i) =>
            expect(Math.abs(c - color[i])).toBeLessThanOrEqual(0.5 / 255),
        );
    });
});
