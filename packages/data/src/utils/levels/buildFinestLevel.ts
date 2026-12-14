import { PREVIEW_FINEST_LEVEL } from './levels.constants';

/**
 * The finest level a cold build asked for level `asked` builds down to: PREVIEW_FINEST_LEVEL from there up, else 0.
 * Snapping to two depths keeps the store to two shapes, so `hasLevel(fileSetName, finest)` is the one test of
 * "built far enough". Anything not a number (a missing query) builds from 0.
 */
export function buildFinestLevel(asked: number): number {
    return asked >= PREVIEW_FINEST_LEVEL ? PREVIEW_FINEST_LEVEL : 0;
}
