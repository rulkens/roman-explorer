import type { ChannelStep } from '../../@types/ChannelStep';

/** `R step/sigma=ratio G ... B ...`, displayed 8-bit units. */
export function describeSteps(steps: ChannelStep[]): string {
    return steps
        .map(
            ({ step, sigma, ratio }, c) =>
                `${'RGB'[c]} ${step.toFixed(1)}/${sigma.toFixed(2)}=${ratio.toFixed(2)}`,
        )
        .join('  ');
}
