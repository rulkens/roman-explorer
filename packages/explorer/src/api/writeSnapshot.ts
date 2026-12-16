import { SNAPSHOT_ROUTE } from '@roman-explorer/data/devServer/snapshot.constants';
import type { Snapshot } from '../@types/store/snapshot/Snapshot';

/**
 * PUTs `snapshot` to the dev server and resolves the path it wrote. A refusal rejects with the server's words and
 * the Response as `cause`; an unreachable server with fetch's own error, as processingRecipeFiles does.
 */
export async function writeSnapshot(snapshot: Snapshot): Promise<string> {
    const body = JSON.stringify(snapshot);
    const response = await fetch(SNAPSHOT_ROUTE, { method: 'PUT', body });
    const text = await response.text();
    if (!response.ok) throw new Error(text || response.statusText, { cause: response });
    return text;
}
