import type { FullscreenPass } from '../../@types/FullscreenPass';
import { encodeFullscreen } from './encodeFullscreen';

/**
 * The frame's tail, after its views are drawn: `blurs` in order (the base view's blur while local contrast draws,
 * the colour noise blur while its σ > 0, the coverage fill), then the output pass onto the canvas. The frame loop
 * and gpu-check both encode the output through it.
 */
export function encodeOutput(
    encoder: GPUCommandEncoder,
    blurs: FullscreenPass[],
    output: FullscreenPass,
): void {
    encodeFullscreen(encoder, [...blurs, output]);
}
