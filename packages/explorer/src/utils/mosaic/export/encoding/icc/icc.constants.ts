import greyDataUrl from './sGrey-v4.icc?inline';
import iccDataUrl from './sRGB-v4.icc?inline';

/** Vite inlines each profile as a base64 data URL; decoded once, here. */
const decode = (dataUrl: string) =>
    Uint8Array.from(atob(dataUrl.slice(dataUrl.indexOf(',') + 1)), (c) => c.charCodeAt(0));

/** The sRGB ICC v4 profile's bytes (sRGB-v4.icc, CC0; source in its LICENSE.md): both encoders' RGB profile. */
export const SRGB_ICC: Uint8Array = decode(iccDataUrl);

/** The grey ICC v4 profile on the sRGB curve (sGrey-v4.icc, CC0): a one-channel TIFF needs a GRAY-class profile. */
export const SGREY_ICC: Uint8Array = decode(greyDataUrl);
