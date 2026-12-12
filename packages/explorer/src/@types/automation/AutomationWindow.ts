/** What `tools/shot` reads from the page; installed on every load. */
export type AutomationWindow = Window & {
    __romanExplorer?: { readonly isSettled: () => boolean };
};
