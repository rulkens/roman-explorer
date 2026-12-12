import type { Vec3 } from '@roman-explorer/shared/@types/math/Vec3';
import type { RgbaImage } from './RgbaImage';

/** A decoded grey preview and its layer colour. */
export type DecodedLayer = { readonly image: RgbaImage; readonly color: Vec3 };
