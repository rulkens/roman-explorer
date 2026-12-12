export type CoverageLayer = {
    show(mocUrl: string): Promise<void>;
    setOpacity(opacity: number): void;
    setVisible(visible: boolean): void;
};
