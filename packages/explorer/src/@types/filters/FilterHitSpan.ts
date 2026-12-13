/**
 * The stretch of the filter chart's wavelength axis in which a pointer selects `filter`.
 * `fromUm` and `toUm` are µm.
 */
export type FilterHitSpan = {
    readonly filter: string;
    readonly fromUm: number;
    readonly toUm: number;
};
