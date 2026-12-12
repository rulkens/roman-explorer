import { expect, test } from 'vitest';
import { sampleRectEdges } from '../../src/services/skyAdapter/utils/sampleRectEdges';
import type { Vec2 } from '@roman-explorer/shared/@types/math/Vec2';

const identity = (x: number, y: number): Vec2 => [x, y];

test('sampleRectEdges walks the four edges clockwise, perSide samples each, corners first', () => {
    const polygon = sampleRectEdges({ x: 0, y: 0, w: 4, h: 8 }, identity, 2)!;
    expect(polygon).toEqual([
        [0, 0],
        [2, 0],
        [4, 0],
        [4, 4],
        [4, 8],
        [2, 8],
        [0, 8],
        [0, 4],
    ]);
});

test('sampleRectEdges is null when any sample is off the projection', () => {
    const offAt = (x: number, y: number) => (x === 2 && y === 0 ? null : identity(x, y));
    expect(sampleRectEdges({ x: 0, y: 0, w: 4, h: 8 }, offAt, 2)).toBeNull();
});
