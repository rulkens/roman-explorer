/**
 * What the pointer watcher hands back to the area-select gesture.
 * `clearHover` drops the hovered skycell; `swallowClick` drops the click that ends this press.
 */
export type PointerControls = { clearHover(): void; swallowClick(): void };
