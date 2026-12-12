/** Half the view diagonal, degrees: the radius of the disc that reaches the corners. `aspect` is height / width. */
export function viewRadius(fovDeg: number, aspect: number): number {
    return Math.hypot(fovDeg, fovDeg * aspect) / 2;
}
