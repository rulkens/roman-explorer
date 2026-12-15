import type { FilterId } from '@roman-explorer/shared/@types/filters/FilterId';
import type { BackgroundPlane } from '../../mosaic/BackgroundPlane';
import type { MeasuredPools } from '../../mosaic/MeasuredPools';
import type { MosaicProgress } from '../../mosaic/MosaicProgress';
import type { GpuStatus } from '../../overlay/GpuStatus';
import type { ClipInspect } from '../../overlay/histogram/ClipInspect';
import type { ClipSide } from '../../overlay/histogram/ClipSide';
import type { OutputHistogram } from '../../overlay/histogram/OutputHistogram';

/**
 * The mosaic slice: how far the selection's mosaic has got, and what was measured of it.
 * Progress, status, the pools, `offsets` and `planes` belong to the current selection; `gpu` to the session.
 * The pools hold the selection's skycells' streamed coadds alone (measureBatchSaga, their one writer), so an area
 * with a processing recipe looks the same whatever was selected before.
 * `offsets` are MJy/sr by fileSetName; `planes` each filter's background plane (backgroundPlanes).
 * `histogram` (the overlay's last readback) and `clipInspect` (the pinned clip overlays) are the session's;
 * `clipPreview`, the side hovered in the panel, is the panel's and goes with the selection.
 * `pixelDeg` is the coadds' L0 pixel in degrees, from the first manifest: every coadd shares the skycell grid, so it is
 * the session's and never reset. null until a manifest arrives.
 */
export type MosaicState = MosaicProgress &
    MeasuredPools & {
        status: 'idle' | 'capped' | 'loading' | 'ready';
        gpu: GpuStatus;
        offsets: Record<string, number>;
        planes: Record<FilterId, BackgroundPlane>;
        histogram: OutputHistogram | null;
        clipInspect: ClipInspect;
        clipPreview: ClipSide | null;
        pixelDeg: number | null;
    };
