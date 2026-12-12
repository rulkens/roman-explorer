/** True when the page was opened on `#debug` (alone or among the view keys: `#debug&ra=…`). */
export function parseDebugHash(hash: string): boolean {
    return new URLSearchParams(hash.replace(/^#/, '')).has('debug');
}
