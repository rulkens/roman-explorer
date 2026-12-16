import { BYTE_UNITS, WHOLE_FROM } from './exportView.constants';

/** A file size in the panel's words, in the largest unit that keeps it at 1 or more; one decimal below 100 units. */
export function formatBytes(bytes: number): string {
    const unit = BYTE_UNITS.findLast(({ bytes: size }) => bytes >= size) ?? BYTE_UNITS[0]!;
    const value = bytes / unit.bytes;
    return `${value < WHOLE_FROM ? value.toFixed(1) : Math.round(value)} ${unit.name}`;
}
