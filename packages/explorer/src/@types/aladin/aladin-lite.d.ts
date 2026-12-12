// Aladin Lite 3.9.5 ships no types; this declares only the calls the sky adapter makes.
declare module 'aladin-lite' {
    export type AladinShape = { readonly __shape: unique symbol };

    export type AladinOverlay = {
        addFootprints(shapes: AladinShape[]): void;
        removeAll(): void;
        hide(): void;
        show(): void;
    };

    export type AladinSource = { readonly __source: unique symbol };

    export type AladinCatalog = {
        addSources(sources: AladinSource[]): void;
        removeAll(): void;
        hide(): void;
        show(): void;
    };

    export type AladinSelection = { x: number; y: number; w: number; h: number };

    export type AladinInstance = {
        addOverlay(overlay: AladinOverlay): void;
        addCatalog(catalog: AladinCatalog): void;
        on(event: 'zoomChanged', callback: (fovDeg: number) => void): void;
        on(
            event: 'mouseMove',
            callback: (e: { ra: number | null; dec: number | null }) => void,
        ): void;
        on(
            event: 'click',
            callback: (e: { ra: number; dec: number; isDragging: boolean }) => void,
        ): void;
        fire(event: 'default'): void;
        select(shape: 'rect', callback: (selection: AladinSelection) => void): void;
        pix2world(x: number, y: number): [number, number] | undefined;
    };

    type AladinOptions = {
        survey?: string;
        projection?: string;
        fov?: number;
        showZoomControl?: boolean;
        showLayersControl?: boolean;
        showFullscreenControl?: boolean;
        showSettingsControl?: boolean;
        showShareControl?: boolean;
        showContextMenu?: boolean;
        showFrame?: boolean;
        showStatusBar?: boolean;
        showCooGridControl?: boolean;
        showProjectionControl?: boolean;
        showSimbadPointerControl?: boolean;
        showCooLocation?: boolean;
        showFov?: boolean;
    };

    type ShapeOptions = { color?: string; lineWidth?: number };

    const A: {
        init: Promise<void>;
        aladin(element: HTMLElement, options: AladinOptions): AladinInstance;
        graphicOverlay(options: ShapeOptions & { name?: string }): AladinOverlay;
        catalog(options: {
            name?: string;
            color?: string;
            sourceSize?: number;
            shape?: 'circle' | 'square';
        }): AladinCatalog;
        source(ra: number, dec: number): AladinSource;
        polygon(vertices: [number, number][], options?: ShapeOptions): AladinShape;
    };
    export default A;
}
