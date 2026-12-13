import type { ChannelStep } from '../../@types/ChannelStep';
import { MAD_SIGMA } from '../../seamCheck.constants';
import { median } from './median';

/**
 * Per channel (`a[c]`, `b[c]` its values): |median(a) - median(b)|, and sigma = MAD_SIGMA x the median absolute
 * deviation of both sets pooled, each about its own median, so the step itself is not counted as noise.
 */
export function channelSteps(a: number[][], b: number[][]): ChannelStep[] {
    return a.map((va, c) => {
        const vb = b[c];
        const [ma, mb] = [median(va), median(vb)];
        const deviations = [...va.map((v) => Math.abs(v - ma)), ...vb.map((v) => Math.abs(v - mb))];
        const sigma = MAD_SIGMA * median(deviations);
        const step = Math.abs(ma - mb);
        return { step, sigma, ratio: sigma > 0 ? step / sigma : step > 0 ? Infinity : 0 };
    });
}
