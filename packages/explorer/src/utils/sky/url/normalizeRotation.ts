/** Folds any angle into (-180, 180], the range Aladin reports; -180 becomes 180. */
export function normalizeRotation(deg: number): number {
    const folded = ((((deg + 180) % 360) + 360) % 360) - 180;
    return folded === -180 ? 180 : folded;
}
