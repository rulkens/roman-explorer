/**
 * The browser window as Playwright tools (`tools/shot`) see it, with the explorer's hook on it.
 * The hook is installed on every load, so a tool polls until it appears.
 */
export type AutomationWindow = Window & {
    __romanExplorer?: {
        readonly isSettled: () => boolean;
        /** Set when the coverage file failed to load, which `isSettled` then never waits out. */
        readonly coverageError: () => string | null;
    };
};
