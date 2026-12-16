import type { Vec3 } from '@roman-explorer/shared/@types/math/Vec3';
import type { Vec4 } from '@roman-explorer/shared/@types/math/Vec4';
import type { Placement } from '../../../../../@types/mosaic/export/encoding/Placement';
import type { PsbLayer } from '../../../../../@types/mosaic/export/encoding/PsbLayer';
import type { PsbLayout } from '../../../../../@types/mosaic/export/encoding/PsbLayout';
import type { ExportPlan } from '../../../../../@types/mosaic/export/ExportPlan';
import type { StackLayer } from '../../../../../@types/mosaic/export/StackLayer';
import { SAMPLE_BYTES, STAGE_CHANNELS, STAGE_NAME } from '../../export.constants';
import { byStage } from '../byStage';
import { SRGB_ICC } from '../icc/icc.constants';
import { bigEndianWriter } from './bigEndianWriter';
import { channelBytes } from './channelBytes';
import { layerRecord } from './layerRecord';
import { opaqueRow } from './opaqueRow';
import {
    PSB_BLEND,
    PSB_BLOCK_ALIGN,
    PSB_BLOCK_SIGNATURE,
    PSB_CLIPPED,
    PSB_COMPRESSION_BYTES,
    PSB_DEPTH,
    PSB_EMPTY_RECT,
    PSB_FILL_SUFFIX,
    PSB_FLAGS,
    PSB_ICC_RESOURCE,
    PSB_LAYER_CHANNELS,
    PSB_LR16_KEY,
    PSB_MODE_RGB,
    PSB_PACKBITS,
    PSB_RAW,
    PSB_RESERVED_BYTES,
    PSB_RESOURCE_ALIGN,
    PSB_RGB_CHANNELS,
    PSB_SIGNATURE,
    PSB_SOLID_COLOUR_KEY,
    PSB_TRANSPARENCY,
    PSB_UNCLIPPED,
    PSB_VERSION,
} from './psb.constants';
import { soCoDescriptor } from './soCoDescriptor';

/**
 * A byte-layout contract, per the spec's PSB table (Adobe's Photoshop File Formats, version 2): header,
 * empty colour mode data, one image resource (1039, the sRGB profile), then layer and mask info holding
 * an empty layer info and an `Lr16` block (16-bit layers live there), then the merged image. u64 fields:
 * the layer-and-mask length, the layer info length, the `Lr16` length and each channel's length in a record.
 * Layers bottom to top: per stack layer a grey layer (Screen) and its hue's fill clipped to it (Multiply),
 * then the hidden composite. A fill has an empty rect, so its channels are only their compression words.
 * Colour planes are raw, filled by the bands; every pixel layer's −1 channel is the same PackBits run of
 * opaque rows, written here. `Lr16`'s length leaves out its pad to 4, as Photoshop writes it; the
 * layer-and-mask length counts the pad, and the merged image starts past it.
 */
export function psbLayout({ frame }: ExportPlan, stack: StackLayer[]): PsbLayout {
    const [width, height] = frame.size;
    const rect: Vec4 = [0, 0, height, width];
    const pixels = (name: string, blend: string, flags: number): PsbLayer => ({
        rect,
        channels: PSB_LAYER_CHANNELS,
        blend,
        clipping: PSB_UNCLIPPED,
        flags,
        name,
        extra: {},
    });
    const fill = (filter: string, rgb: Vec3): PsbLayer => ({
        rect: PSB_EMPTY_RECT,
        channels: PSB_LAYER_CHANNELS,
        blend: PSB_BLEND.fill,
        clipping: PSB_CLIPPED,
        flags: PSB_FLAGS.fill,
        name: `${filter}${PSB_FILL_SUFFIX}`,
        extra: { [PSB_SOLID_COLOUR_KEY]: soCoDescriptor(rgb) },
    });
    const layers = [
        ...stack.flatMap(({ filter, rgb }) => [
            pixels(filter, PSB_BLEND.grey, PSB_FLAGS.grey),
            fill(filter, rgb),
        ]),
        pixels(
            byStage(STAGE_NAME, { kind: 'composite' }),
            PSB_BLEND.composite,
            PSB_FLAGS.composite,
        ),
    ];
    const records = layers.map(layerRecord);
    const channelData = layers.reduce(
        (sum, { rect, channels }) =>
            sum + channels.reduce((s, id) => s + channelBytes(rect, id), 0),
        0,
    );
    const lr16 = 2 + records.reduce((sum, r) => sum + r.length, 0) + channelData; // 2: layer count
    const lr16Padded = Math.ceil(lr16 / PSB_BLOCK_ALIGN) * PSB_BLOCK_ALIGN;

    const resource = bigEndianWriter()
        .ascii(PSB_BLOCK_SIGNATURE)
        .u16(PSB_ICC_RESOURCE)
        .u16(0) // empty Pascal name, padded to even
        .u32(SRGB_ICC.length)
        .raw(SRGB_ICC)
        .pad(PSB_RESOURCE_ALIGN);
    // Layer and mask info: an empty layer info (u64 length), an empty global mask (u32), then the Lr16 block.
    const lr16Head = bigEndianWriter()
        .u64(0)
        .u32(0)
        .ascii(PSB_BLOCK_SIGNATURE)
        .ascii(PSB_LR16_KEY)
        .u64(lr16)
        .bytes();
    const head = bigEndianWriter()
        .ascii(PSB_SIGNATURE)
        .u16(PSB_VERSION)
        .raw(new Uint8Array(PSB_RESERVED_BYTES))
        .u16(STAGE_CHANNELS.composite)
        .u32(height)
        .u32(width)
        .u16(PSB_DEPTH)
        .u16(PSB_MODE_RGB)
        .u32(0) // colour mode data
        .u32(resource.length)
        .raw(resource.bytes())
        .u64(lr16Head.length + lr16Padded)
        .raw(lr16Head)
        .i16(layers.length);
    records.forEach((r) => head.raw(r));

    const word = (offset: number): Placement => ({
        offset,
        bytes: bigEndianWriter().u16(PSB_RAW).bytes(),
    });
    const row = opaqueRow(width);
    const opaque = bigEndianWriter().u16(PSB_PACKBITS);
    for (let y = 0; y < height; y++) opaque.u32(row.length);
    for (let y = 0; y < height; y++) opaque.raw(row);
    const opaqueChannel = opaque.bytes(); // one array, placed once per pixel layer
    const fixed: Placement[] = [{ offset: 0, bytes: head.bytes() }];
    const planes: Record<string, number[]> = {};
    let at = head.length;
    for (const { name, channels, rect } of layers) {
        for (const id of channels) {
            const bytes = channelBytes(rect, id);
            // A fill holds no samples: each of its channels, −1 too, is a bare raw word, and it has no planes.
            const packed = id === PSB_TRANSPARENCY && bytes > PSB_COMPRESSION_BYTES;
            fixed.push(packed ? { offset: at, bytes: opaqueChannel } : word(at));
            if (!packed && bytes > PSB_COMPRESSION_BYTES)
                (planes[name] ??= []).push(at + PSB_COMPRESSION_BYTES);
            at += bytes;
        }
    }
    const mergedAt = at + lr16Padded - lr16;
    if (mergedAt > at) fixed.push({ offset: at, bytes: new Uint8Array(mergedAt - at) });
    fixed.push(word(mergedAt));
    const plane = width * height * SAMPLE_BYTES;
    const mergedStart = mergedAt + PSB_COMPRESSION_BYTES;
    return {
        fixed,
        planes,
        merged: PSB_RGB_CHANNELS.map((c) => mergedStart + c * plane),
        size: mergedStart + STAGE_CHANNELS.composite * plane,
    };
}
