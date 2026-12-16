import type { LevelRoute } from '../../@types/devServer/LevelRoute';
import type { CoaddRef } from '../../@types/levels/CoaddRef';
import { levelChunkSides } from '../../utils/levels/levelChunkSides';
import { CHUNK_PX, CORE_PX, LEVEL_COUNT } from '../../utils/levels/levels.constants';
import {
    CHUNK_SEGMENT_PATTERN,
    EDGES_SEGMENT,
    FILE_SET_PATTERN,
    LEVEL_PATTERN,
    LEVELS_ROUTE_PREFIX,
    MANIFEST_SEGMENT,
    MASK_SEGMENT_SUFFIX,
    PROGRAM_PATTERN,
    PROGRESS_SEGMENT,
} from './levels.constants';

/** A `<level>/<cx>_<cy>` pair inside that level's chunk grid, or its `.mask`, else null. */
function chunkRoute(
    coadd: CoaddRef,
    levelSegment: string,
    chunkSegment: string,
): LevelRoute | null {
    const mask = chunkSegment.endsWith(MASK_SEGMENT_SUFFIX);
    const cell = mask ? chunkSegment.slice(0, -MASK_SEGMENT_SUFFIX.length) : chunkSegment;
    const match = CHUNK_SEGMENT_PATTERN.exec(cell);
    if (!LEVEL_PATTERN.test(levelSegment) || !match) return null;
    const level = Number(levelSegment);
    const side = levelChunkSides(CORE_PX, CHUNK_PX, level).length;
    const [cx, cy] = [Number(match[1]), Number(match[2])];
    if (level >= LEVEL_COUNT || cx >= side || cy >= side) return null;
    const key = { fileSetName: coadd.fileSetName, level, cx, cy };
    return { kind: mask ? 'mask' : 'chunk', coadd, key };
}

/**
 * Parses a still-encoded pathname: segments are matched as they arrive, never decoded, so
 * `%2F` or `..` fails a pattern instead of becoming a path. Null answers 400.
 */
export function parseLevelRoute(pathname: string): LevelRoute | null {
    const [empty, prefix, program, fileSetName, ...rest] = pathname.split('/');
    if (empty !== '' || prefix !== LEVELS_ROUTE_PREFIX) return null;
    if (program === PROGRESS_SEGMENT && fileSetName === undefined) return { kind: 'progress' };
    const named = FILE_SET_PATTERN.exec(fileSetName ?? '');
    if (!PROGRAM_PATTERN.test(program ?? '') || !named || Number(named[1]) !== Number(program))
        return null;
    const coadd = { program: Number(program), fileSetName };
    if (rest.length === 2) return chunkRoute(coadd, rest[0], rest[1]);
    if (rest.length !== 1) return null;
    if (rest[0] === MANIFEST_SEGMENT) return { kind: 'manifest', coadd };
    return rest[0] === EDGES_SEGMENT ? { kind: 'edges', coadd } : null;
}
