import type { MosaicDisplay } from '../../../@types/mosaic/display/MosaicDisplay';
import type { OverlayView } from '../../../@types/overlay/OverlayView';
import { chromaFrame } from './chromaFrame';
import { COVERAGE_FILL_ARCSEC, LOCAL_CONTRAST_PAD_SIGMAS } from './frame.constants';
import { fullWindow } from './fullWindow';

/**
 * The farthest any spatial pass reads past a pixel, in frame device px: the larger of the colour noise and coverage
 * fill blurs' reach (each blurs the screen target on its own). A pixel's bilinear read takes the coarse texels either
 * side of its own, the Gaussian reaches lib/blur.wesl's blurReach past those, and the box makes a texel f frame px.
 * Local contrast's base window carries its own pad (contrastFrame), so it adds nothing here.
 */
export function windowMargin(view: OverlayView, display: MosaicDisplay): number {
    const reaches = [COVERAGE_FILL_ARCSEC, display.chroma.radius]
        .map((radius) => chromaFrame(view, fullWindow(view), radius))
        .filter(({ sigmaPx }) => sigmaPx > 0)
        // blurReach in f32, as the shader computes it from the packed σ: an f64 ceil could fall one texel short.
        .map(
            ({ factor, sigmaPx }) =>
                (Math.ceil(Math.fround(LOCAL_CONTRAST_PAD_SIGMAS * Math.fround(sigmaPx))) + 2) *
                factor,
        );
    return Math.max(...reaches);
}
