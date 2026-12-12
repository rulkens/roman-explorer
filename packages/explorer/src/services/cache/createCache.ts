import type { Cache } from '../../@types/cache/Cache';

/** Past `limit` entries the oldest one goes; a key set again keeps its age. Unbounded without a limit. */
export function createCache<K, V>(limit = Infinity): Cache<K, V> {
    const entries = new Map<K, V>();
    return {
        get: (key) => entries.get(key),
        set(key, value) {
            entries.set(key, value);
            if (entries.size > limit) entries.delete(entries.keys().next().value!);
        },
        has: (key) => entries.has(key),
        delete: (key) => entries.delete(key),
        values: () => entries.values(),
        get size() {
            return entries.size;
        },
    };
}
