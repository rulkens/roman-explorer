import type { RenderStage } from '../RenderStage';
import type { PixelBlock } from './PixelBlock';

/**
 * A full-width band of one stage, starting at frame row `y`.
 * What the saga hands an encoder once every tile of the band is rendered.
 */
export type BandSlice = { stage: RenderStage; y: number; block: PixelBlock };
