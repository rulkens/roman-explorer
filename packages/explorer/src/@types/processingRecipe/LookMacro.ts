import type { MosaicDisplay } from '../mosaic/display/MosaicDisplay';

/**
 * One look trim: its slider label and how a value (−1..1) moves the display row.
 * `apply` at 0 leaves every value as it was; it changes only the fields its LOOK_MACROS row names.
 */
export type LookMacro = {
    label: string;
    apply: (value: number, display: MosaicDisplay) => MosaicDisplay;
};
