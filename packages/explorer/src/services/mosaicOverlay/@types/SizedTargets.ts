import type { FramePasses } from './FramePasses';

/**
 * The part of one view's frame that follows its size: the targets and the bind groups that read them.
 * The frame renderer rebuilds a view's set, destroying the old targets, whenever that view's size changes.
 */
export type SizedTargets = Pick<
    FramePasses,
    | 'members'
    | 'sums'
    | 'softnesses'
    | 'luminance'
    | 'weakest'
    | 'display'
    | 'compositeGroup'
    | 'resolveGroup'
>;
