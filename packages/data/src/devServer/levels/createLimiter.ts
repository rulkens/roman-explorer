/**
 * Runs tasks while their costs sum to at most `budget`, first come first served (a waiting task holds back
 * the ones behind it, so a costly one is never starved); a cost past the budget counts as the whole budget,
 * so the task runs alone. A failing task frees its share.
 */
export function createLimiter(
    budget: number,
): <T>(task: () => Promise<T>, cost?: number) => Promise<T> {
    const costs: number[] = [];
    const wakes: (() => void)[] = [];
    let used = 0;
    const pump = () => {
        while (costs.length && used + costs[0] <= budget) {
            used += costs.shift()!;
            wakes.shift()!();
        }
    };
    return async function limited(task, cost = 1) {
        const share = Math.min(cost, budget);
        await new Promise<void>((wake) => {
            costs.push(share);
            wakes.push(wake);
            pump();
        });
        try {
            return await task();
        } finally {
            used -= share;
            pump();
        }
    };
}
