/** What the search status line says: nothing with no query, how many match, or what to try instead. */
export function searchStatus(query: string, matches: number, total: number): string {
    if (query === '') return '';
    if (matches === 0) return `No program matches “${query}”. Try a target, a filter or a number.`;
    return `${matches} of ${total} programs match “${query}”`;
}
