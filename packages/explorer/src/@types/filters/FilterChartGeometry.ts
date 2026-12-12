export type FilterChartGeometry = {
    /** viewBox units = CSS px at the area panel's content width. */
    readonly width: number;
    readonly minUm: number;
    readonly maxUm: number;
    readonly ticksUm: number[];
    readonly minTargetPx: number;
};
