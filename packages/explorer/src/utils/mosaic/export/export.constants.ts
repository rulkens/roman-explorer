import type { RenderStage } from '../../../@types/mosaic/export/RenderStage';

/** A tile's edge and a band's rows, in px (spec Risks: margin cost). */
export const EXPORT_TILE_PX = 2048;

/** The largest frame edge in px: one composite band at 2048 rows then stays at or under 400 MB. */
export const EXPORT_MAX_EDGE_PX = 32768;

/** Channels a stage writes: a filter is greyscale, the composite is RGB. */
export const STAGE_CHANNELS: Record<RenderStage['kind'], 1 | 3> = { filter: 1, composite: 3 };
