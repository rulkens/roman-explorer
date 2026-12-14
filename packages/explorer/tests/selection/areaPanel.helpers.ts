import type { Skycell } from '@roman-explorer/data/skycells/Skycell';

export function cell(
    name: string,
    filters: Record<string, number>,
    programs: number[] = [1],
): Skycell {
    return {
        name,
        corners: [],
        programs: programs.map((id) => ({ id, title: `P${id}` })),
        filters: Object.entries(filters).map(([filter, exposureTime]) => ({
            filter,
            fileSetName: `${name}_${filter}`,
            program: programs[0],
            exposureTime,
            hasPreview: false,
        })),
    };
}

export function coverageOf(...filters: string[]) {
    return filters.map((filter) => ({ filter, count: 1 }));
}
