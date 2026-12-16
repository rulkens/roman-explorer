import { SAMPLE_BYTES } from '../../export.constants';
import { SGREY_ICC, SRGB_ICC } from '../icc/icc.constants';

/** Little-endian byte order (`II`), the TIFF magic, and the first IFD's offset: right after the 8-byte header. */
export const TIFF_BYTE_ORDER = 0x4949;
export const TIFF_MAGIC = 42;
export const TIFF_IFD_OFFSET = 8;

/** An IFD entry: tag u16, type u16, count u32, then a 4-byte value or the offset of a longer one. */
export const TIFF_ENTRY_BYTES = 12;
export const TIFF_INLINE_BYTES = 4;

/** Field types: their TIFF id, and a value as little-endian words. A RATIONAL is two LONGs (numerator, denominator). */
export const TIFF_TYPES = {
    short: { id: 3, wordBytes: 2, wordsPerValue: 1 },
    long: { id: 4, wordBytes: 4, wordsPerValue: 1 },
    rational: { id: 5, wordBytes: 4, wordsPerValue: 2 },
    undefined: { id: 7, wordBytes: 1, wordsPerValue: 1 },
} as const;

/** Every tag the writer emits; an IFD lists them in ascending order (TIFF 6.0). */
export const TIFF_TAGS = {
    imageWidth: 256,
    imageLength: 257,
    bitsPerSample: 258,
    compression: 259,
    photometric: 262,
    stripOffsets: 273,
    samplesPerPixel: 277,
    rowsPerStrip: 278,
    stripByteCounts: 279,
    xResolution: 282,
    yResolution: 283,
    planarConfiguration: 284,
    resolutionUnit: 296,
    iccProfile: 34675,
} as const;

export const TIFF_BITS_PER_SAMPLE = SAMPLE_BYTES * 8;
export const TIFF_NO_COMPRESSION = 1;
/** PhotometricInterpretation by channel count: 1 is grey with black at zero, 2 is RGB. */
export const TIFF_PHOTOMETRIC: Record<1 | 3, number> = { 1: 1, 3: 2 };
/** The ICC profile by channel count: a grey file needs a GRAY-class profile, an RGB one the sRGB profile. */
export const ICC_BY_CHANNELS: Record<1 | 3, Uint8Array> = { 1: SGREY_ICC, 3: SRGB_ICC };
/** Chunky: a pixel's samples sit together (rgbrgb…), as a PixelBlock holds them. */
export const TIFF_PLANAR_CHUNKY = 1;
/** 72 per inch (unit 2): the conventional placeholder; an export has no physical size. */
export const TIFF_RESOLUTION = 72;
export const TIFF_RESOLUTION_UNIT_INCH = 2;

export const TIFF_EXTENSION = '.tif';
export const TIFF_SCRIPT_EXTENSION = '.jsx';

/** The template's placeholders (photoshopScript.jsx), each replaced by a JSON literal. */
export const SCRIPT_COMPOSITE_TOKEN = '__COMPOSITE_FILE__';
export const SCRIPT_LAYERS_TOKEN = '__LAYERS__';
