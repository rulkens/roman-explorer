/** A decoded block's bytes seen as f32, without a copy: the decoders hand out little-endian bytes. */
export function f32View(raw: Uint8Array): Float32Array {
    return new Float32Array(
        raw.buffer,
        raw.byteOffset,
        raw.length / Float32Array.BYTES_PER_ELEMENT,
    );
}
