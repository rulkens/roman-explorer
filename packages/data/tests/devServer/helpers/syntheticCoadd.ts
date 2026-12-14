/** Test-only: the NGC 2862 F158 coadd as a synthetic ASDF, served by a fake S3 range reader. */
import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';
import type { BuildReporter } from '../../../src/@types/devServer/BuildReporter';
import type { RangeReader } from '../../../src/@types/devServer/RangeReader';
import type { CoaddRef } from '../../../src/@types/levels/CoaddRef';

export const coadd: CoaddRef = {
    program: 1020,
    fileSetName: 'r01020_p_v04003001005001_142p27x59y40_f158',
};
const url = `https://stpubdata.s3.us-east-1.amazonaws.com/roman/public/1020/L3/${coadd.fileSetName}_coadd.asdf`;
const RAW_BYTES = 5000 * 5000 * 4;
const PADDING_BYTES = 8;

/**
 * One lz4 chunk: the floats 1, 2, 3, 4 as literals, then one match at offset 16 for the rest of
 * the 100 MB, so every row repeats [1, 2, 3, 4] and the match length needs ~390 k extension bytes.
 */
function lz4Chunk(): Uint8Array {
    const literals = new Uint8Array(new Float32Array([1, 2, 3, 4]).buffer);
    const extra = RAW_BYTES - literals.length - 4 - 15;
    const block = [0xff, literals.length - 15, ...literals, 16, 0];
    const tail = new Uint8Array(Math.floor(extra / 255) + 1).fill(255);
    tail[tail.length - 1] = extra % 255;
    const frame = new Uint8Array(8 + block.length + tail.length);
    const view = new DataView(frame.buffer);
    view.setUint32(0, frame.length - 4);
    view.setUint32(4, RAW_BYTES, true);
    frame.set(block, 8);
    frame.set(tail, 8 + block.length);
    return frame;
}

/**
 * The fixture's YAML head, one lz4 block (54-byte header with its MD5, then zero padding up to
 * `allocatedSize`, so hashing past `usedSize` fails), then the block index naming it.
 */
export function syntheticAsdf(): Uint8Array {
    const head = readFileSync(
        new URL('../../fixtures/asdf/ngc2862-head-excerpt.yaml', import.meta.url),
    );
    const used = lz4Chunk();
    const header = new Uint8Array(54);
    const view = new DataView(header.buffer);
    header.set([0xd3, 0x42, 0x4c, 0x4b, 0, 48, 0, 0, 0, 0, 0x6c, 0x7a, 0x34, 0]);
    view.setBigUint64(14, BigInt(used.length + PADDING_BYTES));
    view.setBigUint64(22, BigInt(used.length));
    view.setBigUint64(30, BigInt(RAW_BYTES));
    header.set(createHash('md5').update(used).digest(), 38);
    const index = new TextEncoder().encode(
        `#ASDF BLOCK INDEX\n%YAML 1.1\n---\n- ${head.length}\n...\n`,
    );
    const blockEnd = head.length + header.length + used.length + PADDING_BYTES;
    const file = new Uint8Array(blockEnd + index.length);
    file.set(head, 0);
    file.set(header, head.length);
    file.set(used, head.length + header.length);
    file.set(index, blockEnd);
    return file;
}

/**
 * Serves the file only at the coadd's S3 URL and refuses ranges past either end, as S3 would.
 * A read reports its whole length at once.
 */
export function fakeReader(file: Uint8Array): RangeReader {
    const check = (at: string) => {
        if (at !== url) throw new Error(`unexpected url ${at}`);
    };
    return {
        size: async (at) => (check(at), file.length),
        read: async (at, start, end, onRead) => {
            check(at);
            if (start < 0 || end >= file.length || end < start)
                throw new Error(`bad range ${start}-${end}`);
            onRead?.(end - start + 1);
            return file.subarray(start, end + 1);
        },
    };
}

/** A reporter that drops everything, for tests that do not look at progress. */
export const silentReport: BuildReporter = { stage() {}, read() {} };

/**
 * ms: a cold build of this 100 MB coadd takes ~1.5 s alone but nears vitest's 5 s default with the whole suite
 * running beside it; a file whose tests build sets this as its timeout.
 */
export const BUILD_TEST_TIMEOUT_MS = 15_000;
