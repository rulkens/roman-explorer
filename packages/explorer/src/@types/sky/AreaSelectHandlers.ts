/** What the area-select gesture calls back into: the pointer watcher owns hover and click swallowing. */
export type AreaSelectHandlers = {
    clearHover(): void;
    onTap(ra: number, dec: number): void;
    swallowClick(): void;
};
