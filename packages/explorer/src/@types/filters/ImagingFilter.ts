/**
 * One Roman imaging filter, as the filter chart draws it.
 * Simplified from the published effective-area plot.
 */
export type ImagingFilter = {
    readonly id: string;
    /** Band edges, µm. */
    readonly minUm: number;
    readonly maxUm: number;
    /** Approximate peak effective area, m²; only sets relative band height. */
    readonly peakM2: number;
    /** F146: drawn behind the others as a dashed outline, its own target row. */
    readonly wide: boolean;
};
