import type { FramePasses } from './FramePasses';

/**
 * The part of a frame that follows the canvas size: the targets and the bind groups that read them.
 * The frame loop rebuilds it, destroying the old targets, whenever the canvas changes size.
 */
export type SizedTargets = Pick<
    FramePasses,
    'members' | 'sums' | 'softnesses' | 'luminance' | 'compositeGroup' | 'resolveGroup'
>;
