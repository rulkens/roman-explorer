import type { SkycellsResponse } from '@roman-explorer/api/@types/SkycellsResponse';

export async function fetchSkycells(
    ranges: [number, number][],
    signal: AbortSignal,
): Promise<SkycellsResponse> {
    const hp = ranges.map(([a, b]) => `${a}-${b}`).join(',');
    const response = await fetch(`/api/skycells?hp=${hp}`, { signal });
    if (!response.ok) throw new Error(`/api/skycells returned ${response.status}`);
    return response.json();
}
