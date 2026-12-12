import type { ViewLink } from './ViewLink';

/** The live view: a ViewLink plus `radius`, half the view diagonal in degrees. */
export type SkyView = ViewLink & { radius: number };
