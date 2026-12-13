/** Runs at most `limit` tasks at once, first come first served; a failing task frees its slot. */
export function createPartLimiter(limit: number): <T>(task: () => Promise<T>) => Promise<T> {
    const queued: (() => void)[] = [];
    let running = 0;
    return async function limited(task) {
        if (running >= limit) await new Promise<void>((go) => queued.push(go));
        else running++;
        try {
            return await task();
        } finally {
            // The slot passes straight to the next in line, so `running` stays put.
            const next = queued.shift();
            if (next) next();
            else running--;
        }
    };
}
