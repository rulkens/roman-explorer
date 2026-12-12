import type { AladinShape } from 'aladin-lite';

/** Aladin recolours and selects shapes by stroke hit test; ours answer to our own cell hit test instead. */
export function inertShape(shape: AladinShape): AladinShape {
    return Object.assign(shape, { isInStroke: () => false });
}
