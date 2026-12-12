export function formatExposure(seconds: number): string {
    // Round first: 999.6 must read '1.0 ks', not '1000 s'.
    const rounded = Math.round(seconds);
    return rounded < 1000 ? `${rounded} s` : `${(rounded / 1000).toFixed(1)} ks`;
}
