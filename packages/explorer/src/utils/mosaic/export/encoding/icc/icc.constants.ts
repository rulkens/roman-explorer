import iccDataUrl from './sRGB-v4.icc?inline';

/**
 * The sRGB ICC v4 profile's bytes (sRGB-v4.icc, CC0; source in its LICENSE.md), the one profile both encoders embed.
 * Vite inlines the file as a base64 data URL; decoded once, here.
 */
export const SRGB_ICC: Uint8Array = Uint8Array.from(
    atob(iccDataUrl.slice(iccDataUrl.indexOf(',') + 1)),
    (c) => c.charCodeAt(0),
);
