import type { Skycell } from '@roman-explorer/data/skycells/Skycell';

/** Median `exposureTime` (seconds) over every filter entry of every skycell; 0 when there are none. */
export function typicalExposure(skycells: Skycell[]): number {
    const times = skycells
        .flatMap((cell) => cell.filters.map((f) => f.exposureTime))
        .sort((a, b) => a - b);
    if (times.length === 0) return 0;
    const mid = times.length >> 1;
    return times.length % 2 ? times[mid] : (times[mid - 1] + times[mid]) / 2;
}
