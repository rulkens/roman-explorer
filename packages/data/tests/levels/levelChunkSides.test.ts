import { expect, test } from 'vitest';
import { levelChunkSides } from '../../src/utils/levels/levelChunkSides';

test('a level splits into full chunks and a narrower last one', () => {
    expect(levelChunkSides(4800, 1000, 0)).toEqual([1000, 1000, 1000, 1000, 800]);
    expect(levelChunkSides(4800, 1000, 1)).toEqual([1000, 1000, 400]);
    expect(levelChunkSides(4800, 600, 5)).toEqual([150]);
});
