import type { MosaicDisplay } from '../mosaic/display/MosaicDisplay';

/**
 * One look trim: its slider label, the tip on the slider giving its unit and range, and how a value (−1..1) moves
 * the display row. `apply` at 0 leaves every value as it was; it changes only the fields its LOOK_MACROS row names.
 */
export type LookMacro = {
    label: string;
    hint: string;
    apply: (value: number, display: MosaicDisplay) => MosaicDisplay;
};
