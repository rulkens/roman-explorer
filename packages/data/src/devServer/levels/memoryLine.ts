import { BYTES_PER_MB } from './levels.constants';

/**
 * macOS RSS keeps freed malloc pages, so RSS alone reads like a leak; the heap and the
 * ArrayBuffer total show what is still alive.
 */
export function memoryLine(): string {
    const { rss, heapUsed, arrayBuffers } = process.memoryUsage();
    const mb = (bytes: number) => (bytes / BYTES_PER_MB).toFixed(0);
    return `rss ${mb(rss)} MB, heap ${mb(heapUsed)} MB, arrayBuffers ${mb(arrayBuffers)} MB`;
}
