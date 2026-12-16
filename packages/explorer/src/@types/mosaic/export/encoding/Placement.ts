/**
 * Bytes to write at a byte `offset` of one file.
 * Encoders speak only in placements, so the sink stays a dumb random-access writer.
 */
export type Placement = { offset: number; bytes: Uint8Array };
