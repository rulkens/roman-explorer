import { HP_ORDER } from '@roman-explorer/data/skycells.constants';
import { MAX_RANGES } from '../api.constants';

const HP_COUNT = 12 * 4 ** HP_ORDER;
const RANGE = /^(\d+)-(\d+)$/;

/** Parses `a-b,c-d`; null when anything is off, so the caller can answer 400. */
export function parseHpRanges(param: string | null): [number, number][] | null {
    if (!param) return null;
    const parts = param.split(',');
    if (parts.length > MAX_RANGES) return null;
    const ranges: [number, number][] = [];
    for (const part of parts) {
        const match = RANGE.exec(part);
        if (!match) return null;
        const a = Number(match[1]);
        const b = Number(match[2]);
        if (a > b || b >= HP_COUNT) return null;
        ranges.push([a, b]);
    }
    return ranges;
}
