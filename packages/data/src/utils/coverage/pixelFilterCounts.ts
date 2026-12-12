import type { PixelFilters } from '../../@types/skycells/PixelFilters';

/** Per pixel, how many DISTINCT filters the skycells covering it add up to (skycells overlap at their edges). */
export function pixelFilterCounts(skycells: PixelFilters[]): Map<number, number> {
    const seen = new Map<number, Set<string>>();
    for (const { pixels, filters } of skycells) {
        for (const pixel of pixels) {
            let set = seen.get(pixel);
            if (!set) seen.set(pixel, (set = new Set()));
            for (const filter of filters) set.add(filter);
        }
    }
    return new Map([...seen].map(([pixel, set]) => [pixel, set.size]));
}
