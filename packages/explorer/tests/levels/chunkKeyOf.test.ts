import { expect, test } from 'vitest';
import { chunkId } from '../../src/utils/levels/chunkId';
import { chunkKeyOf } from '../../src/utils/levels/chunkKeyOf';

test('chunkKeyOf reads back what chunkId wrote, underscores in the name included', () => {
    const key = {
        fileSetName: 'r01020_p_v04003001005001_142p27x59y40_f158',
        level: 2,
        cx: 10,
        cy: 3,
    };
    expect(chunkKeyOf(chunkId(key))).toEqual(key);
});
