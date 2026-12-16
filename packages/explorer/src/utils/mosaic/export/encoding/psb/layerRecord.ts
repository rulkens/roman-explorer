import type { PsbLayer } from '../../../../../@types/mosaic/export/encoding/PsbLayer';
import { bigEndianWriter } from './bigEndianWriter';
import { channelBytes } from './channelBytes';
import {
    PSB_BLENDING_RANGE,
    PSB_BLENDING_RANGES,
    PSB_BLOCK_ALIGN,
    PSB_BLOCK_SIGNATURE,
    PSB_NAME_ALIGN,
    PSB_OPACITY,
    PSB_UNICODE_NAME_KEY,
} from './psb.constants';

/**
 * One layer record, big-endian, PSB widths: each channel's data length is u64; the extra-data length and
 * the tagged blocks inside it stay u32. No mask (length 0); every layer gets Photoshop's default
 * blending ranges. Field order and blocks follow a file Photoshop saved (tiny16.psb).
 */
export function layerRecord({
    rect,
    channels,
    blend,
    clipping,
    flags,
    name,
    extra,
}: PsbLayer): Uint8Array {
    const blocks = { ...extra, [PSB_UNICODE_NAME_KEY]: bigEndianWriter().unicode(name).bytes() };
    const extraData = bigEndianWriter()
        .u32(0) // mask data
        .u32(PSB_BLENDING_RANGES * 4);
    for (let i = 0; i < PSB_BLENDING_RANGES; i++) extraData.u32(PSB_BLENDING_RANGE);
    // The Pascal name pads to 4 counting its length byte; everything before it is a multiple of 4.
    extraData.u8(name.length).ascii(name).pad(PSB_NAME_ALIGN);
    for (const [key, data] of Object.entries(blocks))
        extraData.ascii(PSB_BLOCK_SIGNATURE).ascii(key).block(PSB_BLOCK_ALIGN, data);
    const w = bigEndianWriter();
    rect.forEach((edge) => w.i32(edge));
    w.u16(channels.length);
    channels.forEach((id) => w.i16(id).u64(channelBytes(rect, id)));
    return w
        .ascii(PSB_BLOCK_SIGNATURE)
        .ascii(blend)
        .u8(PSB_OPACITY)
        .u8(clipping)
        .u8(flags)
        .u8(0)
        .u32(extraData.length)
        .raw(extraData.bytes())
        .bytes();
}
