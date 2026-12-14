import { chunkKeyOf } from '../../../../utils/levels/chunkKeyOf';

/** The chunk ids of a level finer than `level`: a plan whose finest level is coarser never draws them. */
export function chunksFinerThan(ids: string[], level: number): string[] {
    return ids.filter((id) => chunkKeyOf(id).level < level);
}
