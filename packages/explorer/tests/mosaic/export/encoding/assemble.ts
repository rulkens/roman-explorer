import type { BandSlice } from '../../../../src/@types/mosaic/export/encoding/BandSlice';
import type { Encoder } from '../../../../src/@types/mosaic/export/encoding/Encoder';

/** The one file's bytes after its fixed placements and the given bands' writes. */
export function assemble(encoder: Encoder, bands: BandSlice[]): Uint8Array {
    const [{ size, fixed }] = encoder.files;
    const file = new Uint8Array(size);
    for (const p of fixed) file.set(p.bytes, p.offset);
    for (const w of bands.flatMap((b) => encoder.place(b))) file.set(w.bytes, w.offset);
    return file;
}
