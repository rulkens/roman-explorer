import type { PlotBox } from '../../@types/filters/PlotBox';

/** A trapezoid on `box`'s bottom edge, its top `inset` narrower on each side, top corners rounded by `radius`. */
export function bandPath(box: PlotBox, inset: number, radius: number): string {
    const { left, right, top, bottom } = box;
    const side = Math.hypot(inset, bottom - top);
    // The rounding starts `radius` down each slanted side, along its unit vector.
    const dx = (radius * inset) / side;
    const dy = (radius * (bottom - top)) / side;
    const n = (v: number) => +v.toFixed(2);
    return [
        `M${n(left)},${n(bottom)}`,
        `L${n(left + inset - dx)},${n(top + dy)}`,
        `Q${n(left + inset)},${n(top)} ${n(left + inset + radius)},${n(top)}`,
        `L${n(right - inset - radius)},${n(top)}`,
        `Q${n(right - inset)},${n(top)} ${n(right - inset + dx)},${n(top + dy)}`,
        `L${n(right)},${n(bottom)}Z`,
    ].join('');
}
