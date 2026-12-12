/** What `tools/shot` reads from the page; installed on every load. */
export type AutomationWindow = Window & {
    __romanExplorer?: {
        readonly isSettled: () => boolean;
        /** Set when the coverage file failed to load, which `isSettled` then never waits out. */
        readonly coverageError: () => string | null;
    };
};
