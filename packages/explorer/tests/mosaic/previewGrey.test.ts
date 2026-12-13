import { expect, test } from 'vitest';
import { previewGrey } from '../../src/utils/mosaic/previewGrey';

// W is MAST's flat white, o is afmhot red 90 (only red rises below half scale: t = 90 / 510 = 3/17).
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

test('previewGrey marks edge-joined white as NaN and keeps an enclosed white core', () => {
    const grey = previewGrey(image(['WWWW', 'Wooo', 'ooWo', 'oooo']));

    expect([grey.width, grey.height]).toEqual([4, 4]);
    const at = (x: number, y: number) => grey.data[y * 4 + x];
    expect([at(0, 0), at(3, 0), at(0, 1)]).toEqual([NaN, NaN, NaN]);
    expect(at(2, 2)).toBe(1);
    expect(at(1, 1)).toBeCloseTo(3 / 17, 6);
    expect(at(3, 3)).toBeCloseTo(3 / 17, 6);
});
