import type { LevelImage } from '../../@types/levels/LevelImage';
import { binBlocks } from './binBlocks';

/** Next pyramid level: exact halving, throws on an odd side. */
export function binLevel(image: LevelImage): LevelImage {
    return binBlocks(image, 2);
}
