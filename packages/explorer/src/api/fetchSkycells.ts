import { HP_PARAM, SKYCELLS_PATH } from '@roman-explorer/api/api.constants';
import type { SkycellsResponse } from '@roman-explorer/api/@types/SkycellsResponse';
import type { Vec2 } from '@roman-explorer/shared/@types/math/Vec2';

export async function fetchSkycells(
    ranges: Vec2[],
    signal: AbortSignal,
): Promise<SkycellsResponse> {
    const hp = ranges.map(([a, b]) => `${a}-${b}`).join(',');
    const response = await fetch(`${SKYCELLS_PATH}?${HP_PARAM}=${hp}`, { signal });
    if (!response.ok) throw new Error(`${SKYCELLS_PATH} returned ${response.status}`);
    return response.json();
}
