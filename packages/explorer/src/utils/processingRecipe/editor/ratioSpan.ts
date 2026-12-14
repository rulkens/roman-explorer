/** A trim's factor range at −1 and +1 for a shape × 2^(stops · v), as a tip reads it ("×0.5–×2"). */
export function ratioSpan(stops: number): string {
    const at = (v: number) => String(Number((2 ** (stops * v)).toFixed(2)));
    return `×${at(-1)}–×${at(1)}`;
}
