import type { LevelImage } from './LevelImage';

/**
 * An image ringed by `gutter` pixels per side that overlap its neighbours.
 * `width`/`height` include the ring.
 */
export type GutteredImage = LevelImage & { gutter: number };
