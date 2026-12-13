import type { ResidentUpdate } from '../../../../@types/levels/ResidentUpdate';

/**
 * Marks `id` most recently used, then evicts the least recently used past `limit`, never one in `keep`
 * (what is on screen now): with only kept chunks left the list outgrows the limit rather than thrash.
 */
export function touchResident(
    resident: string[],
    id: string,
    limit: number,
    keep: ReadonlySet<string>,
): ResidentUpdate {
    let over = resident.filter((r) => r !== id).length + 1 - limit;
    const evicted: string[] = [];
    const kept = resident.filter((r) => {
        if (r === id) return false;
        if (over <= 0 || keep.has(r)) return true;
        evicted.push(r);
        over -= 1;
        return false;
    });
    return { resident: [...kept, id], evicted };
}
