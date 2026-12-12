import type { BandLayout } from '../../@types/filters/BandLayout';
import type { FilterChartGeometry } from '../../@types/filters/FilterChartGeometry';
import type { ImagingFilter } from '../../@types/filters/ImagingFilter';
import { bandPath } from './bandPath';
import { chartBaseline } from './chartBaseline';
import { filterHitSpans } from './filterHitSpans';
import { wavelengthToX } from './wavelengthToX';

/** Wide band first so it draws behind. Narrow labels alternate between two rows by wavelength
 *  order, which keeps same-row neighbours far enough apart for `F087·99`. */
export function layoutFilterChart(
    filters: ImagingFilter[],
    geometry: FilterChartGeometry,
): BandLayout[] {
    const { minUm, maxUm, wideRowHeight, labelRowHeight, plotHeight, bandInset, bandRadius } =
        geometry;
    const x = (um: number) => wavelengthToX(um, geometry);
    const baseline = chartBaseline(geometry);
    const narrow = filters.filter((f) => !f.wide);
    const maxPeak = Math.max(...narrow.map((f) => f.peakM2));
    const spans = filterHitSpans(narrow, minUm, maxUm);

    const wide = filters
        .filter((f) => f.wide)
        .map((f) => ({
            filter: f.id,
            wide: true,
            // Rises to the wide row, taller than any narrow band, so its label and target have room.
            path: bandPath(
                { left: x(f.minUm), right: x(f.maxUm), top: wideRowHeight, bottom: baseline },
                bandInset,
                bandRadius,
            ),
            label: { x: x(f.maxUm) - bandInset, y: wideRowHeight / 2, anchor: 'end' as const },
            // Its row's free middle: the narrow bands fill the plot under F146.
            check: { x: (x(f.minUm) + x(f.maxUm)) / 2, y: wideRowHeight / 2 },
            hit: { x: x(f.minUm), y: 0, width: x(f.maxUm) - x(f.minUm), height: wideRowHeight },
        }));

    const bands = narrow.map((f, i) => {
        const top = baseline - (plotHeight * f.peakM2) / maxPeak;
        const span = spans[i];
        return {
            filter: f.id,
            wide: false,
            path: bandPath(
                { left: x(f.minUm), right: x(f.maxUm), top, bottom: baseline },
                bandInset,
                bandRadius,
            ),
            label: {
                x: x((f.minUm + f.maxUm) / 2),
                y: wideRowHeight + (i % 2) * labelRowHeight + labelRowHeight / 2,
                anchor: 'middle' as const,
            },
            // Low in the plot, where even the shortest band is wide and tall enough to hold it.
            check: { x: x((f.minUm + f.maxUm) / 2), y: baseline - plotHeight / 4 },
            hit: {
                x: x(span.fromUm),
                y: wideRowHeight,
                width: x(span.toUm) - x(span.fromUm),
                height: baseline - wideRowHeight,
            },
        };
    });

    return [...wide, ...bands];
}
