import type { ViewLink } from './ViewLink';

/** The live view: `center` [ra, dec], `radius` (half the diagonal) and `fovDeg` (across the screen) and `rotationDeg` (Aladin's angle to north), degrees. */
export type SkyView = ViewLink & { radius: number };
