import { expect, test } from 'vitest';
import { chunkLevel } from '../../src/utils/levels/chunkLevel';

const ramp = new Float32Array(64).map((_, i) => Math.floor(i / 8) * 10 + (i % 8));
/** Every pixel flagged, so a gutter pixel past the core reads 0 only if nothing was copied there. */
const flagged = new Uint8Array(64).fill(1);

test("chunk gutters equal the neighbour's edge and NaN past the core", () => {
    const chunks = chunkLevel({ width: 8, height: 8, data: ramp, mask: flagged }, 'set', 3, 4, 1);
    expect(chunks.map((c) => [c.key.cx, c.key.cy])).toEqual([
        [0, 0],
        [1, 0],
        [0, 1],
        [1, 1],
    ]);
    const c = chunks[0];
    expect([c.width, c.height]).toEqual([6, 6]);
    const at = (row: number, col: number) => c.data[row * 6 + col];
    for (let row = 1; row <= 5; row++) expect(at(row, 5)).toBe((row - 1) * 10 + 4);
    expect(at(5, 5)).toBe(44);
    for (let i = 0; i < 6; i++) {
        expect(at(0, i)).toBeNaN();
        expect(at(i, 0)).toBeNaN();
    }
    expect(at(1, 1)).toBe(0);
});

test("a chunk's mask is cut like its values: the neighbour's bits in the gutter, 0 past the core", () => {
    const mask = new Uint8Array(64).map((_, i) => (i % 8 === 4 ? 2 : 1));
    const [c] = chunkLevel({ width: 8, height: 8, data: ramp, mask }, 'set', 3, 4, 1);
    const row = (j: number) => Array.from(c.mask.subarray(j * 6, j * 6 + 6));
    expect(row(0)).toEqual([0, 0, 0, 0, 0, 0]);
    // Column 0 lies past the core edge; column 5 is the neighbour's first column, source column 4.
    expect(row(1)).toEqual([0, 1, 1, 1, 1, 2]);
});

test('a short last chunk takes the remaining pixels', () => {
    const image = { width: 6, height: 6, data: new Float32Array(36), mask: new Uint8Array(36) };
    expect(chunkLevel(image, 's', 0, 4, 1).map((c) => c.width)).toEqual([6, 4, 6, 4]);
});
