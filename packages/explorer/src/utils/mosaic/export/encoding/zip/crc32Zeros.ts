import { crc32 } from './crc32';
import { CRC32_ZEROS } from './zip.constants';

/** crc32 continued over `length` zero bytes, a run at a time: a gap no write covered reads back as zeros. */
export function crc32Zeros(length: number, crc: number): number {
    let c = crc;
    for (let left = length; left > 0; left -= CRC32_ZEROS.length)
        c = crc32(CRC32_ZEROS.subarray(0, Math.min(left, CRC32_ZEROS.length)), c);
    return c;
}
