import type { LevelManifest } from '../../../@types/levels/LevelManifest';
import {
    CHUNK_PX,
    CORE_PX,
    EDGE_BIN,
    GUTTER_PX,
    LEVEL_COUNT,
} from '../../../utils/levels/levels.constants';
import { DETECTOR_GAINS } from '../../../utils/stack/gains/gains.constants';

// Kept out of utils/levels/levels.constants.ts, which the explorer imports, so the gain table stays out of its bundle.
export const LEVEL_MANIFEST_VERSION = 8;
/**
 * What every manifest is built with: the builder stamps these fields and the store treats a
 * cached manifest that differs in any of them as absent, so changing a constant rebuilds.
 */
export const LEVEL_BUILD_FIELDS: Pick<
    LevelManifest,
    'format' | 'version' | 'corePx' | 'chunkPx' | 'gutterPx' | 'levels' | 'edgeBin' | 'gains'
> = {
    format: 'rx-levels',
    version: LEVEL_MANIFEST_VERSION,
    corePx: CORE_PX,
    chunkPx: CHUNK_PX,
    gutterPx: GUTTER_PX,
    levels: LEVEL_COUNT,
    edgeBin: EDGE_BIN,
    gains: DETECTOR_GAINS.id,
};
