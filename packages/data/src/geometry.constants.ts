import { DEG } from './skycells.constants';

/** A gnomonic projection blows up toward 90 degrees from its centre, so anything past this is out of range. */
export const MAX_RADIUS_DEG = 80;
/** Cosine of that radius: a point with a smaller dot product with the centre is out of range. */
export const MIN_COS = Math.cos(MAX_RADIUS_DEG * DEG);
