export const cappedText = (cap: number, selected: number) =>
    `Select ${cap} skycells or fewer for a colour mosaic, ${selected} selected`;
export const loadingText = (done: number, total: number) =>
    `Building ${done} of ${total} tiles · previews shown`;
export const PROGRESS_LABEL = 'Building tiles';
export const failedText = (failed: number) =>
    `${failed} ${failed === 1 ? 'tile' : 'tiles'} failed ·`;
/** The whole area starts again: built tiles return from the server's cache, failed ones build anew. */
export const RETRY_LABEL = 'Build again';
export const LOST_TEXT = 'Colour previews stopped ·';
export const RESTART_LABEL = 'Reload page';
