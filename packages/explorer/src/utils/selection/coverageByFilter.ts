import type { Skycell } from '@roman-explorer/data/skycells/Skycell';
import type { FilterCoverage } from '../../@types/selection/FilterCoverage';

export function coverageByFilter(skycells: Skycell[]): FilterCoverage[] {
    const counts = new Map<string, number>();
    for (const cell of skycells)
        for (const { filter } of cell.filters) counts.set(filter, (counts.get(filter) ?? 0) + 1);
    return [...counts]
        .map(([filter, count]) => ({ filter, count }))
        .sort((a, b) => a.filter.localeCompare(b.filter));
}
