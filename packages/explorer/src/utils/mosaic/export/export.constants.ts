import type { StageRow } from '../../../@types/mosaic/export/encoding/StageRow';
import type { RenderStage } from '../../../@types/mosaic/export/RenderStage';

/** A tile's edge and a band's rows, in px (spec Risks: margin cost). */
export const EXPORT_TILE_PX = 2048;

/** The largest frame edge in px: one composite band at 2048 rows then stays at or under 400 MB. */
export const EXPORT_MAX_EDGE_PX = 32768;

/** Channels a stage writes: a filter is greyscale, the composite is RGB. */
export const STAGE_CHANNELS: Record<RenderStage['kind'], 1 | 3> = { filter: 1, composite: 3 };

/** Bytes per sample in every export: 16-bit, the one depth TIFF and PSB both write. */
export const SAMPLE_BYTES = 2;

/** Photoshop reads a colour's channels as 0–255: the script's hues and a PSB fill's `SoCo` doubles. */
export const PHOTOSHOP_RGB_SCALE = 255;

/** A stage's name in what an export writes (a TIFF's file name, a PSB's layer name): its filter id, or `composite`. */
export const STAGE_NAME: StageRow<string> = {
    filter: ({ filter }) => filter,
    composite: () => 'composite',
};

/** The stage a PSB's merged layer and a composite TIFF stand for. */
export const COMPOSITE_STAGE: RenderStage = { kind: 'composite' };

/** Points per edge when a drawn area's outline is densified along its great circles: a 2° box at dec 80 bows ~11 px
 * past its corners at L0, and 16 chords leave a few hundredths of a px of that. */
export const EXPORT_EDGE_SAMPLES = 16;
