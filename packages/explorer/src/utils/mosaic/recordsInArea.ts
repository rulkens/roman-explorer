/** The records whose coadd is in `area` (`areaCoadds`), so a filter toggled off and on keeps its own and an area change drops them. */
export function recordsInArea<T>(records: Record<string, T>, area: Set<string>): Record<string, T> {
    return Object.fromEntries(Object.entries(records).filter(([name]) => area.has(name)));
}
