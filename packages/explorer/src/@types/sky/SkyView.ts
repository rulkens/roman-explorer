import type { ViewLink } from '@roman-explorer/shared/@types/sky/ViewLink';

/**
 * The sky widget's live view: where it points, how wide and how it is turned.
 * A ViewLink plus `radius`, half the view diagonal in degrees.
 */
export type SkyView = ViewLink & { radius: number };
