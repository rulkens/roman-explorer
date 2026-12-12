export const cappedText = (cap: number, selected: number) =>
    `Select ${cap} skycells or fewer for a colour mosaic, ${selected} selected`;
export const loadingText = (done: number, total: number) =>
    `Building ${done} of ${total} tiles · previews shown`;
export const PROGRESS_LABEL = 'Building tiles';
export const failedText = (failed: number) =>
    `${failed} ${failed === 1 ? 'tile' : 'tiles'} failed ·`;
export const RETRY_LABEL = 'Retry';
export const LOST_TEXT = 'Colour previews stopped ·';
export const RESTART_LABEL = 'Restart';
export const PREVIEWS_ONLY_TEXT = 'Float tiles cover up to 16 skycells · previews shown';
export const NO_DEV_SERVER_TEXT = 'Float tiles need the dev server · previews shown';
