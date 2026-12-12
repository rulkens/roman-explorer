import type { FilterId } from '@roman-explorer/shared/@types/filters/FilterId';

/** The overlay's texture key for a cell's preview in one filter. */
export function previewId(cell: string, filter: FilterId): string {
    return `${cell}|${filter}`;
}
