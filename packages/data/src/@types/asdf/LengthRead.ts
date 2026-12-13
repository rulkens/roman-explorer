/**
 * A length read from an lz4 token nibble plus its extension bytes.
 * `length` is the full count; `next` is the source position after the extension bytes.
 */
export type LengthRead = { length: number; next: number };
