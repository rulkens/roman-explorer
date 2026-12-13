import type { PointerControls } from './PointerControls';

/**
 * What the area-select gesture calls back into: the pointer watcher's controls, plus the tap.
 * `onTap` gets the [ra, dec] degrees of a Shift-press too small to count as a box.
 */
export type AreaSelectHandlers = PointerControls & { onTap(ra: number, dec: number): void };
