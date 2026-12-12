import type { Vec3 } from '@roman-explorer/shared/@types/math/Vec3';

/** A filter the fixed colours leave out draws nothing; black says so on its swatch. */
export const NO_COLOUR: Vec3 = [0, 0, 0];
export const swatchLabel = (filter: string) => `${filter} colour`;
