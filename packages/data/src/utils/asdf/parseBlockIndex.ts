import { BLOCK_INDEX_MARKER } from './asdf.constants';

/** Absolute block offsets from the `#ASDF BLOCK INDEX` YAML list at the end of the file. */
export function parseBlockIndex(tail: Uint8Array): number[] {
    const text = new TextDecoder('latin1').decode(tail);
    const at = text.indexOf(BLOCK_INDEX_MARKER);
    if (at < 0) throw new Error('ASDF block index not found in the file tail');
    return [...text.slice(at).matchAll(/^- (\d+)/gm)].map((m) => Number(m[1]));
}
