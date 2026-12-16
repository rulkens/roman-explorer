import { SNAPSHOT_PARTS } from '../snapshot.constants';

/**
 * Why a PUT body is not a snapshot, or null when it is: a JSON object with a string `when` and an object for each
 * of SNAPSHOT_PARTS. The parts' insides are the explorer's to shape; the file is read, never parsed back.
 */
export function checkSnapshotBody(text: string): string | null {
    let body: unknown;
    try {
        body = JSON.parse(text);
    } catch {
        return 'body is not JSON';
    }
    if (typeof body !== 'object' || body === null || Array.isArray(body)) {
        return 'body is not a JSON object';
    }
    const fields = body as Record<string, unknown>;
    if (typeof fields.when !== 'string') return 'when is not a string';
    const missing = SNAPSHOT_PARTS.filter(
        (part) => typeof fields[part] !== 'object' || fields[part] === null,
    );
    return missing.length > 0 ? `missing ${missing.join(', ')}` : null;
}
