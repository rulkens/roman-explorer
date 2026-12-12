import { describe, expect, it } from 'vitest';
import { noDataMask } from '../../src/utils/mosaic/noDataMask';

// W is flat white, o is signal. Rows top to bottom.
const image = (rows: string[]) =>
    ({
        width: rows[0]!.length,
        height: rows.length,
        data: Uint8ClampedArray.from(
            rows.flatMap((row) =>
                [...row].flatMap((c) => (c === 'W' ? [255, 255, 255, 255] : [90, 0, 0, 255])),
            ),
        ),
    }) as ImageData;
const asRows = (mask: Uint8Array, width: number) =>
    Array.from({ length: mask.length / width }, (_, y) =>
        [...mask.slice(y * width, (y + 1) * width)].map((m) => (m ? 'x' : '.')).join(''),
    );

describe('noDataMask', () => {
    it('marks white that reaches the edge and keeps a white star core inside the data', () => {
        const mask = noDataMask(image(['WWWWW', 'WWooo', 'WoWoo', 'Woooo']));
        expect(asRows(mask, 5)).toEqual(['xxxxx', 'xx...', 'x....', 'x....']);
    });
});
