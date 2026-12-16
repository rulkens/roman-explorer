import { describe, expect, it } from 'vitest';
import { paddedRowBytes } from '../../src/services/tileReader/utils/paddedRowBytes';
import { unpadRows } from '../../src/services/tileReader/utils/unpadRows';

describe('the tile reader’s readback rows', () => {
    it('pads a row up to the next 256 B and leaves a 256 B multiple as it is', () => {
        expect(paddedRowBytes(3, 16)).toBe(256); // 48 B
        expect(paddedRowBytes(16, 16)).toBe(256); // 256 B exactly
        expect(paddedRowBytes(17, 16)).toBe(512); // 272 B
    });

    it('packs each row and drops the padding', () => {
        // Two rows of 3 bytes, 8 apart; the padding holds 99s, which must not survive.
        const padded = Uint8Array.from([1, 2, 3, 99, 99, 99, 99, 99, 4, 5, 6, 99]);
        expect([...unpadRows(padded, 3, 2, 8)]).toEqual([1, 2, 3, 4, 5, 6]);
    });
});
