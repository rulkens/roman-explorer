/** Where one filter band draws, in the chart's viewBox units. */
export type BandLayout = {
    readonly filter: string;
    readonly wide: boolean;
    /** Rounded trapezoid standing on the baseline. */
    readonly path: string;
    readonly label: { readonly x: number; readonly y: number; readonly anchor: 'middle' | 'end' };
    /** Centre of the selection's check-mark chip. */
    readonly check: { readonly x: number; readonly y: number };
    /** The band's pointer target; the boxes of all bands never overlap. */
    readonly hit: {
        readonly x: number;
        readonly y: number;
        readonly width: number;
        readonly height: number;
    };
};
