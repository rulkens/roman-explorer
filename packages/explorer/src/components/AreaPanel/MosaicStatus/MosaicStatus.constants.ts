export const cappedText = (cap: number, selected: number) =>
    `Select ${cap} skycells or fewer for a colour mosaic, ${selected} selected`;
export const loadingText = (done: number, total: number) =>
    `Building preview · ${done} of ${total}`;
export const PROGRESS_LABEL = 'Building preview';
// A failed tile is retried by toggling a band in the filter chart (RETRY_WRITERS).
export const failedText = (failed: number) =>
    `${failed} ${failed === 1 ? 'skycell' : 'skycells'} could not be coloured · toggle a filter to retry`;
