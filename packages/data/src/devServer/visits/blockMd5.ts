import { createHash } from 'node:crypto';

/** Lowercase hex MD5 of a block's used bytes, as ASDF stores it in the block header. */
export function blockMd5(used: Uint8Array): string {
    return createHash('md5').update(used).digest('hex');
}
