/**
 * An axis-aligned box on the filter chart, the outline a band's shape is fitted to.
 * In the chart's viewBox units; y grows downward.
 */
export type PlotBox = {
    readonly left: number;
    readonly right: number;
    readonly top: number;
    readonly bottom: number;
};
