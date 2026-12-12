/** What a log slider shows and stores: three significant digits keep a ratio-scale value readable. */
export function toThreeSignificant(value: number): number {
    return Number(value.toPrecision(3));
}
