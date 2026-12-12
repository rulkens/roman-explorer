import { expect, test } from 'vitest';
import { parseBlockIndex } from '../../src/utils/asdf/parseBlockIndex';

const bytes = (text: string) => new TextEncoder().encode(text);

test('parseBlockIndex lists the offsets after the index marker', () => {
    const tail = bytes(
        'garbage - 5\n#ASDF BLOCK INDEX\n%YAML 1.1\n---\n- 2457600\n- 67591234\n...\n',
    );
    expect(parseBlockIndex(tail)).toEqual([2457600, 67591234]);
});

test('parseBlockIndex throws on a tail without the marker', () => {
    expect(() => parseBlockIndex(bytes('- 12\n- 34\n'))).toThrow(/block index/i);
});
