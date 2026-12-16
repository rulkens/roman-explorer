import type { LevelImage } from '../levels/LevelImage';
import type { TanWcs } from '../levels/TanWcs';

/**
 * A pair's science image as its visits stack it, before the hole pass, and the grid every visit shares:
 * the first visit's TAN WCS, already shifted onto the core.
 */
export type StackedSource = { image: LevelImage; wcs: TanWcs };
