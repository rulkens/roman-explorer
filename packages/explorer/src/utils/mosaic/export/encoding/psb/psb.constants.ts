import type { Vec4 } from '@roman-explorer/shared/@types/math/Vec4';

/** Adobe's Photoshop File Formats Specification: a PSB is version 2 of `8BPS`, big-endian throughout. */
export const PSB_SIGNATURE = '8BPS';
export const PSB_VERSION = 2;
export const PSB_RESERVED_BYTES = 6;
/** Three channels, 16 bits each, colour mode 3 (RGB): every layer, grey ones included, is RGB. */
export const PSB_CHANNELS = 3;
export const PSB_DEPTH = 16;
export const PSB_MODE_RGB = 3;

/** The signature of an image resource and of a tagged (additional layer information) block. */
export const PSB_BLOCK_SIGNATURE = '8BIM';
/** Image resource 1039 holds an ICC profile. */
export const PSB_ICC_RESOURCE = 1039;
/** 16-bit documents keep their layers in an `Lr16` block; the layer info section stays empty. */
export const PSB_LR16_KEY = 'Lr16';
export const PSB_UNICODE_NAME_KEY = 'luni';
export const PSB_SOLID_COLOUR_KEY = 'SoCo';
/** Tagged blocks pad their data to a multiple of 4; the length field counts the pad. */
export const PSB_BLOCK_ALIGN = 4;
/** A layer's Pascal name pads to a multiple of 4, its length byte included. */
export const PSB_NAME_ALIGN = 4;
/** An image resource's data pads to even; its length field does not count the pad. */
export const PSB_RESOURCE_ALIGN = 2;

/** Channel data: a u16 compression word (0, raw), then the plane's 16-bit samples. */
export const PSB_RAW = 0;
export const PSB_COMPRESSION_BYTES = 2;
export const PSB_SAMPLE_BYTES = 2;

/** Channel ids: 0–2 are R, G, B; −1 is transparency, which Photoshop lists for a layer without pixels. */
export const PSB_RGB_CHANNELS = [0, 1, 2];
export const PSB_FILL_CHANNELS = [-1, 0, 1, 2];
/** A fill layer's rect (top, left, bottom, right): empty, as Photoshop draws a fill from its `SoCo`, not its pixels. */
export const PSB_EMPTY_RECT: Vec4 = [0, 0, 0, 0];

/** Blend keys, 4 chars each. A grey layer screens onto the stack; its fill multiplies the hue in. */
export const PSB_BLEND = { grey: 'scrn', fill: 'mul ', composite: 'norm' } as const;
export const PSB_OPACITY = 255;
/** Clipping 1 clips a layer to the one below it. */
export const PSB_CLIPPED = 1;
export const PSB_UNCLIPPED = 0;
/** Layer flag bit 1. The spec calls it "visible", but a set bit hides the layer. */
export const PSB_HIDDEN = 0x02;
export const PSB_SHOWN = 0;
/** A fill layer's name is its filter's with this after it. */
export const PSB_FILL_SUFFIX = ' hue';

/** The `SoCo` payload: descriptor version 16, then a descriptor of class `null` with one `Clr ` item, an `RGBC`
 * object of three doubles. A descriptor's name is a Unicode string; Photoshop writes an empty one as one null. */
export const PSB_DESCRIPTOR_VERSION = 16;
export const PSB_DESCRIPTOR_NAME = '\u0000';
export const PSB_DESCRIPTOR_CLASS = 'null';
export const PSB_COLOUR_KEY = 'Clr ';
export const PSB_OBJECT_TYPE = 'Objc';
export const PSB_RGB_CLASS = 'RGBC';
export const PSB_DOUBLE_TYPE = 'doub';
export const PSB_RGB_KEYS = ['Rd  ', 'Grn ', 'Bl  '];

export const PSB_EXTENSION = '.psb';
