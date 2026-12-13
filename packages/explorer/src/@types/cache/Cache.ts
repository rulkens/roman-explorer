/**
 * A keyed in-memory store, the one every cache in services/ is built on (`createCache`).
 * A bounded one drops its oldest entry first.
 */
export type Cache<K, V> = {
    get(key: K): V | undefined;
    set(key: K, value: V): void;
    has(key: K): boolean;
    delete(key: K): boolean;
    values(): IterableIterator<V>;
    readonly size: number;
};
