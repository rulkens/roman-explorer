import { CRC32_TABLE } from './zip.constants';

/** The CRC-32 zip stores, continued from `crc` (0 to start): crc32(b, crc32(a)) is the CRC of a then b. */
export function crc32(bytes: Uint8Array, crc = 0): number {
    let c = ~crc >>> 0;
    for (let i = 0; i < bytes.length; i++) c = CRC32_TABLE[(c ^ bytes[i]) & 0xff] ^ (c >>> 8);
    return ~c >>> 0;
}
