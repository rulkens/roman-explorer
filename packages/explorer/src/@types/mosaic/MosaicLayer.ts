import type { CoaddRef } from '@roman-explorer/data/@types/levels/CoaddRef';
import type { Vec3 } from '@roman-explorer/shared/@types/math/Vec3';

/** One filter's coadd in a tile and the colour it adds to the image, RGB weights 0–1. */
export type MosaicLayer = { readonly coadd: CoaddRef; readonly color: Vec3 };
