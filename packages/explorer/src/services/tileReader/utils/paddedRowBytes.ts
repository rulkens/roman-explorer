import { TILE_READER_ROW_ALIGN_BYTES } from '../tileReader.constants';

/** The bytes per row `copyTextureToBuffer` takes for `width` texels of `texelBytes`: rounded up to the 256 B rule. */
export function paddedRowBytes(width: number, texelBytes: number): number {
    return (
        Math.ceil((width * texelBytes) / TILE_READER_ROW_ALIGN_BYTES) * TILE_READER_ROW_ALIGN_BYTES
    );
}
