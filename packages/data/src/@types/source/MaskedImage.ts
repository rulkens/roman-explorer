import type { LevelImage } from '../levels/LevelImage';

/**
 * A float image with a u8 flag per pixel, same layout: the source after the hole pass, or a level of it.
 * Bits are `MASK_SATURATED` and `MASK_FILLED` (`source.constants`); `markHoles` alone sets them.
 */
export type MaskedImage = LevelImage & { mask: Uint8Array };
