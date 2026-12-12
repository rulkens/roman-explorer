import { HP_COUNT, HP_RANGE_PATTERN, MAX_RANGES } from '../api.constants';

/** Parses `a-b,c-d`; null when anything is off, so the caller can answer 400. */
export function parseHpRanges(param: string | null): [number, number][] | null {
    if (!param) return null;
    const parts = param.split(',');
    if (parts.length > MAX_RANGES) return null;
    const ranges: [number, number][] = [];
    for (const part of parts) {
        const match = HP_RANGE_PATTERN.exec(part);
        if (!match) return null;
        const a = Number(match[1]);
        const b = Number(match[2]);
        if (a > b || b >= HP_COUNT) return null;
        ranges.push([a, b]);
    }
    return ranges;
}
