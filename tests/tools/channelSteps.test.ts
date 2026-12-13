import { expect, test } from 'vitest';
import { channelSteps } from '../../tools/seamCheck/page/stats/channelSteps';

test('the step is between medians and sigma pools each side about its own median', () => {
    // a: median 10, |deviations| 2 1 0 1 2; b: median 13, |deviations| 1 0 0 1 7 (a star). Pooled:
    // 0 0 0 1 1 1 1 2 2 7, median 1, so sigma = 1.4826 and the step of 3 is 2.02 sigma. A sigma about
    // one shared median would count the step itself as noise.
    const [step] = channelSteps([[8, 9, 10, 11, 12]], [[12, 13, 13, 14, 20]]);
    expect(step.step).toBe(3);
    expect(step.sigma).toBeCloseTo(1.4826, 6);
    expect(step.ratio).toBeCloseTo(2.0235, 4);
});

test('an empty side fails every comparison instead of passing as a zero step', () => {
    const [step] = channelSteps([[]], [[5, 5]]);
    expect(step.step <= step.sigma).toBe(false);
});
