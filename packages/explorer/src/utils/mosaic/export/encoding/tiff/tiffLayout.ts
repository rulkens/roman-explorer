import type { Vec2 } from '@roman-explorer/shared/@types/math/Vec2';
import type { TiffLayout } from '../../../../../@types/mosaic/export/encoding/TiffLayout';
import { SAMPLE_BYTES } from '../../export.constants';
import {
    ICC_BY_CHANNELS,
    TIFF_BITS_PER_SAMPLE,
    TIFF_BYTE_ORDER,
    TIFF_ENTRY_BYTES,
    TIFF_IFD_OFFSET,
    TIFF_INLINE_BYTES,
    TIFF_MAGIC,
    TIFF_NO_COMPRESSION,
    TIFF_PHOTOMETRIC,
    TIFF_PLANAR_CHUNKY,
    TIFF_RESOLUTION,
    TIFF_RESOLUTION_UNIT_INCH,
    TIFF_TAGS,
    TIFF_TYPES,
} from './tiff.constants';

/**
 * One TIFF's fixed bytes (header, IFD, out-of-line values) and where its pixel data starts.
 * A byte-layout contract, per the spec's TIFF table: little-endian, 14 entries in tag order, one
 * strip per `rowsPerStrip` rows, values over 4 bytes out of line at even offsets, the profile last.
 * Offsets are u32: a file over 2³² − 1 bytes is refused before it is written (FILE_SIZE_CAP in encoding.constants.ts).
 */
export function tiffLayout(
    [width, height]: Vec2,
    channels: 1 | 3,
    rowsPerStrip: number,
): TiffLayout {
    const rowBytes = width * channels * SAMPLE_BYTES;
    const strips = Array.from({ length: Math.ceil(height / rowsPerStrip) }, (_, i) => i);
    const { short, long, rational, undefined: raw } = TIFF_TYPES;
    // Strip offsets need dataStart, which needs only the entries' sizes: measure at 0, then lay out.
    const entries = (dataStart: number) =>
        [
            [TIFF_TAGS.imageWidth, long, [width]],
            [TIFF_TAGS.imageLength, long, [height]],
            [TIFF_TAGS.bitsPerSample, short, Array(channels).fill(TIFF_BITS_PER_SAMPLE)],
            [TIFF_TAGS.compression, short, [TIFF_NO_COMPRESSION]],
            [TIFF_TAGS.photometric, short, [TIFF_PHOTOMETRIC[channels]]],
            [
                TIFF_TAGS.stripOffsets,
                long,
                strips.map((i) => dataStart + i * rowsPerStrip * rowBytes),
            ],
            [TIFF_TAGS.samplesPerPixel, short, [channels]],
            [TIFF_TAGS.rowsPerStrip, long, [rowsPerStrip]],
            [
                TIFF_TAGS.stripByteCounts,
                long,
                strips.map((i) => Math.min(rowsPerStrip, height - i * rowsPerStrip) * rowBytes),
            ],
            [TIFF_TAGS.xResolution, rational, [TIFF_RESOLUTION, 1]],
            [TIFF_TAGS.yResolution, rational, [TIFF_RESOLUTION, 1]],
            [TIFF_TAGS.planarConfiguration, short, [TIFF_PLANAR_CHUNKY]],
            [TIFF_TAGS.resolutionUnit, short, [TIFF_RESOLUTION_UNIT_INCH]],
            [TIFF_TAGS.iccProfile, raw, [...ICC_BY_CHANNELS[channels]]],
        ] as const;
    const valueBytes = ([, type, words]: ReturnType<typeof entries>[number]) =>
        words.length * type.wordBytes;
    const even = (n: number) => n + (n % 2);
    const ifdEnd = TIFF_IFD_OFFSET + 2 + entries(0).length * TIFF_ENTRY_BYTES + 4; // next IFD: 0
    const dataStart = entries(0).reduce(
        (end, entry) =>
            valueBytes(entry) > TIFF_INLINE_BYTES ? even(end + valueBytes(entry)) : end,
        ifdEnd,
    );

    const header = new Uint8Array(dataStart);
    const put = (at: number, value: number, bytes: number) => {
        for (let b = 0; b < bytes; b++) header[at + b] = (value >>> (8 * b)) & 0xff;
    };
    put(0, TIFF_BYTE_ORDER, 2);
    put(2, TIFF_MAGIC, 2);
    put(4, TIFF_IFD_OFFSET, 4);
    const laid = entries(dataStart);
    put(TIFF_IFD_OFFSET, laid.length, 2);
    let outOfLine = ifdEnd;
    laid.forEach((entry, i) => {
        const [tag, type, words] = entry;
        const at = TIFF_IFD_OFFSET + 2 + i * TIFF_ENTRY_BYTES;
        put(at, tag, 2);
        put(at + 2, type.id, 2);
        put(at + 4, words.length / type.wordsPerValue, 4);
        const inline = valueBytes(entry) <= TIFF_INLINE_BYTES;
        if (!inline) put(at + 8, outOfLine, 4);
        const start = inline ? at + 8 : outOfLine;
        words.forEach((word, w) => put(start + w * type.wordBytes, word, type.wordBytes));
        if (!inline) outOfLine = even(outOfLine + valueBytes(entry));
    });
    return { header, dataStart, fileSize: dataStart + height * rowBytes };
}
