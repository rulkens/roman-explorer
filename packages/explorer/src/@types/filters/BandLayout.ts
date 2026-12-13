/**
 * Where one filter band draws in the filter chart, in the chart's viewBox units.
 * `wide` marks the wide band (F146), drawn behind the narrow ones.
 * `label` is where the band's name sits and how it is anchored there.
 */
export type BandLayout = {
    readonly filter: string;
    readonly wide: boolean;
    /** Rounded trapezoid standing on the baseline. */
    readonly path: string;
    readonly label: { readonly x: number; readonly y: number; readonly anchor: 'middle' | 'end' };
    /** The band's pointer target; the boxes of all bands never overlap. */
    readonly hit: {
        readonly x: number;
        readonly y: number;
        readonly width: number;
        readonly height: number;
    };
};
