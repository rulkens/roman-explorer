export const cappedText = (cap: number, selected: number) =>
    `Select ${cap} skycells or fewer for a colour mosaic, ${selected} selected`;
export const loadingText = (done: number, total: number) =>
    `Building preview · ${done} of ${total}`;
export const failedText = (failed: number) =>
    `${failed} ${failed === 1 ? 'preview' : 'previews'} unavailable`;
