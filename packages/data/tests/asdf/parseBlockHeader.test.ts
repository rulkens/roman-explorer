import { expect, test } from 'vitest';
import { parseBlockHeader } from '../../src/utils/asdf/parseBlockHeader';

function header(magic: number[]): Uint8Array {
    const bytes = new Uint8Array(54);
    const view = new DataView(bytes.buffer);
    bytes.set(magic, 0);
    view.setUint16(4, 48);
    view.setUint32(6, 0);
    bytes.set([0x6c, 0x7a, 0x34, 0], 10);
    view.setBigUint64(14, 1000n);
    view.setBigUint64(22, 900n);
    view.setBigUint64(30, 4000n);
    return bytes;
}

test('parseBlockHeader reads used and data size from a synthetic header', () => {
    expect(parseBlockHeader(header([0xd3, 0x42, 0x4c, 0x4b]))).toEqual({
        headerSize: 48,
        flags: 0,
        compression: 'lz4',
        allocatedSize: 1000,
        usedSize: 900,
        dataSize: 4000,
    });
});

test('parseBlockHeader throws without the block magic', () => {
    expect(() => parseBlockHeader(header([0, 0, 0, 0]))).toThrow(/magic/);
});
