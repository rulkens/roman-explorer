import type { FramePasses } from './FramePasses';

/** The part of a view's frame that follows its size: the targets and the bind groups that read them. */
export type SizedTargets = Pick<
    FramePasses,
    'members' | 'sums' | 'softnesses' | 'luminance' | 'display' | 'compositeGroup' | 'resolveGroup'
>;
