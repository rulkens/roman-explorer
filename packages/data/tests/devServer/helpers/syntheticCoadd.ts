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
/** The coadd's ASDF on MAST's S3, where the fake reader serves it. */
export const coaddUrl = ({ program, fileSetName }: CoaddRef) =>
    `https://stpubdata.s3.us-east-1.amazonaws.com/roman/public/${program}/L3/${fileSetName}_coadd.asdf`;
const RAW_BYTES = 5000 * 5000 * 4;
const PADDING_BYTES = 8;
/** The science image's four values, repeated along every row. */
const SCIENCE_PATTERN = new Float32Array([1, 2, 3, 4]);
/** A member of a program no gain table holds (99999), so its gain is 1 and the science stays as written. */
const UNGAINED_MEMBER = 'r9999904003001005001_0001_wfi13_f158_cal.asdf';
/** The fixture's `members` flow sequence, which wraps over lines up to its closing bracket. */
const MEMBERS = /^( {6}members: )\[[^\]]*\]/m;

/**
 * One lz4 chunk: the 16 bytes of `pattern` as literals, then one match at offset 16 for the rest of
 * the 100 MB, so every row repeats them and the match length needs ~390 k extension bytes.
 */
function lz4Chunk(pattern: Float32Array | Uint32Array): Uint8Array {
    const literals = new Uint8Array(pattern.buffer);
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

/** A 54-byte block header with the MD5 of `used`, then `used`, then zero padding up to `allocatedSize`. */
function block(used: Uint8Array): Uint8Array {
    const out = new Uint8Array(54 + used.length + PADDING_BYTES);
    const view = new DataView(out.buffer);
    out.set([0xd3, 0x42, 0x4c, 0x4b, 0, 48, 0, 0, 0, 0, 0x6c, 0x7a, 0x34, 0]);
    view.setBigUint64(14, BigInt(used.length + PADDING_BYTES));
    view.setBigUint64(22, BigInt(used.length));
    view.setBigUint64(30, BigInt(RAW_BYTES));
    out.set(createHash('md5').update(used).digest(), 38);
    out.set(used, 54);
    return out;
}

/**
 * The fixture's YAML head naming `member` as its one input, then its blocks (hashing past `usedSize`
 * fails on the padding), then the block index naming them. The science is `[1, 2, 3, 4]` along each row
 * by default, or constant at `science`; then a constant `weight`, and every pixel made by input 0 alone
 * (blocks 0, 1 and 2, as the head names them).
 */
export function syntheticAsdf(science?: number, weight = 1, member = UNGAINED_MEMBER): Uint8Array {
    const fixture = readFileSync(
        new URL('../../fixtures/asdf/ngc2862-head-excerpt.yaml', import.meta.url),
        'latin1',
    );
    const head = Buffer.from(fixture.replace(MEMBERS, `$1[${member}]`), 'latin1');
    const blocks = [
        block(
            lz4Chunk(science === undefined ? SCIENCE_PATTERN : new Float32Array(4).fill(science)),
        ),
        block(lz4Chunk(new Float32Array(4).fill(weight))),
        block(lz4Chunk(new Uint32Array(4).fill(1))),
    ];
    const offsets: number[] = [];
    let at = head.length;
    for (const b of blocks) [offsets[offsets.length], at] = [at, at + b.length];
    const index = new TextEncoder().encode(
        `#ASDF BLOCK INDEX\n%YAML 1.1\n---\n${offsets.map((o) => `- ${o}\n`).join('')}...\n`,
    );
    const file = new Uint8Array(at + index.length);
    file.set(head, 0);
    blocks.forEach((b, i) => file.set(b, offsets[i]));
    file.set(index, at);
    return file;
}

/**
 * Serves `file` only at the coadd's S3 URL, and each of `others` at its own, and refuses ranges past
 * either end, as S3 would. A read reports its whole length at once.
 */
export function fakeReader(
    file: Uint8Array,
    others: readonly [CoaddRef, Uint8Array][] = [],
): RangeReader {
    const files = new Map([
        [coaddUrl(coadd), file],
        ...others.map(([ref, f]) => [coaddUrl(ref), f] as const),
    ]);
    const fileAt = (at: string) => {
        const found = files.get(at);
        if (!found) throw new Error(`unexpected url ${at}`);
        return found;
    };
    return {
        size: async (at) => fileAt(at).length,
        read: async (at, start, end, onRead) => {
            const served = fileAt(at);
            if (start < 0 || end >= served.length || end < start)
                throw new Error(`bad range ${start}-${end}`);
            onRead?.(end - start + 1);
            return served.subarray(start, end + 1);
        },
    };
}

/** A reporter that drops everything, for tests that do not look at progress. */
export const silentReport: BuildReporter = { stage() {}, read() {}, step() {} };

/**
 * ms: a cold build of this 100 MB coadd takes ~1.5 s alone but nears vitest's 5 s default with the whole suite
 * running beside it; a file whose tests build sets this as its timeout.
 */
export const BUILD_TEST_TIMEOUT_MS = 15_000;
