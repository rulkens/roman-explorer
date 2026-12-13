import type { FramePasses } from './FramePasses';

/** The part of a frame that follows the canvas size: the targets and the bind groups that read them. */
export type SizedTargets = Pick<
    FramePasses,
    'members' | 'sums' | 'softnesses' | 'luminance' | 'display' | 'compositeGroup' | 'resolveGroup'
> & {
    /** The output pass's bind group 0 (`OutputPasses.group`): the display row and `display`. */
    outputGroup: GPUBindGroup;
};
