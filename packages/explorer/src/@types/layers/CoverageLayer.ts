/**
 * The sky layer showing where Roman has observed: the coverage MOC, filled by filter count.
 * `show` loads a MocsByCount JSON and draws each count in that count's outline colour.
 * `setOpacity` (0–1) scales the layer's own full opacity; `setVisible` hides it without unloading.
 */
export type CoverageLayer = {
    show(mocUrl: string): Promise<void>;
    setOpacity(opacity: number): void;
    setVisible(visible: boolean): void;
};
