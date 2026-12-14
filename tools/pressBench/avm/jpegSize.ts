import type { Vec2 } from '@roman-explorer/shared/@types/math/Vec2';
import { JPEG_SOF_MARKERS } from '../pressBench.constants';

/** [width, height] from a JPEG's start-of-frame segment; null when the bytes hold none before the scan. */
export function jpegSize(bytes: Uint8Array): Vec2 | null {
    let i = 2;
    while (i + 9 < bytes.length && bytes[i] === 0xff) {
        const marker = bytes[i + 1];
        if (JPEG_SOF_MARKERS.includes(marker))
            return [(bytes[i + 7] << 8) | bytes[i + 8], (bytes[i + 5] << 8) | bytes[i + 6]];
        i += 2 + ((bytes[i + 2] << 8) | bytes[i + 3]);
    }
    return null;
}
