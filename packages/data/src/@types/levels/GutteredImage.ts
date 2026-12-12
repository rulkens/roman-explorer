import type { LevelImage } from './LevelImage';

/** An image whose outer `gutter` px per side overlap its neighbours; `width`/`height` include the ring. */
export type GutteredImage = LevelImage & { gutter: number };
