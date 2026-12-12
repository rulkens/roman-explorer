import { CROP_PX, SOURCE_PX } from '@roman-explorer/data/utils/levels/levels.constants';

/** Quads per mesh side: enough that a TAN-to-sphere chord stays under a pixel across one 600 px chunk. */
export const MESH_GRID = 8;

/** A preview PNG shows the full 5000 px cell, of which the float levels keep only the core. */
export const PREVIEW_CORE_INSET = CROP_PX / SOURCE_PX;
