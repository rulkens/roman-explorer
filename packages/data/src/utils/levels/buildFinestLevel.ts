import { PREVIEW_FINEST_LEVEL } from './levels.constants';

/** Two depths only, so `hasLevel(name, finest)` is the one "built far enough" test; NaN builds from 0. */
export function buildFinestLevel(asked: number): number {
    return asked >= PREVIEW_FINEST_LEVEL ? PREVIEW_FINEST_LEVEL : 0;
}
