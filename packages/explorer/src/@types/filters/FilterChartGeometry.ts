/**
 * The filter chart's fixed dimensions: its wavelength axis and the heights of its rows.
 * Wavelengths are µm; lengths are viewBox units.
 * `minTargetPx` is the narrowest a band's pointer target may be; only the tests enforce it.
 */
export type FilterChartGeometry = {
    /** viewBox units = CSS px at the area panel's content width. */
    readonly width: number;
    readonly minUm: number;
    readonly maxUm: number;
    readonly ticksUm: number[];
    readonly minTargetPx: number;
    /** Rows, top to bottom: F146's target, two rows of narrow labels, the plot, the tick labels. */
    readonly wideRowHeight: number;
    readonly labelRowHeight: number;
    readonly plotHeight: number;
    readonly tickRowHeight: number;
    /** How far each band's top edge sits in from its base edges. */
    readonly bandInset: number;
    readonly bandRadius: number;
};
