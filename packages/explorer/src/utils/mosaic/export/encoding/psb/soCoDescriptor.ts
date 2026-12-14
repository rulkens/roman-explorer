import type { Vec3 } from '@roman-explorer/shared/@types/math/Vec3';
import { PHOTOSHOP_RGB_SCALE } from '../../export.constants';
import { bigEndianWriter } from './bigEndianWriter';
import {
    PSB_COLOUR_KEY,
    PSB_DESCRIPTOR_CLASS,
    PSB_DESCRIPTOR_NAME,
    PSB_DESCRIPTOR_VERSION,
    PSB_DOUBLE_TYPE,
    PSB_OBJECT_TYPE,
    PSB_RGB_CLASS,
    PSB_RGB_KEYS,
} from './psb.constants';

/**
 * The 'SoCo' tagged block's payload: a solid-colour fill of `rgb` (sRGB 0–1), as 0–255 doubles.
 * A descriptor key or class id is a u32 length then its chars, where length 0 means "4 chars follow".
 * The bytes are this reading of Adobe's spec; Task 14's fixture from Photoshop settles them.
 */
export function soCoDescriptor(rgb: Vec3): Uint8Array {
    const w = bigEndianWriter()
        .u32(PSB_DESCRIPTOR_VERSION)
        .unicode(PSB_DESCRIPTOR_NAME)
        .u32(0)
        .ascii(PSB_DESCRIPTOR_CLASS)
        .u32(1)
        .u32(0)
        .ascii(PSB_COLOUR_KEY)
        .ascii(PSB_OBJECT_TYPE)
        .unicode(PSB_DESCRIPTOR_NAME)
        .u32(0)
        .ascii(PSB_RGB_CLASS)
        .u32(PSB_RGB_KEYS.length);
    PSB_RGB_KEYS.forEach((key, c) =>
        w
            .u32(0)
            .ascii(key)
            .ascii(PSB_DOUBLE_TYPE)
            .f64(rgb[c] * PHOTOSHOP_RGB_SCALE),
    );
    return w.bytes();
}
