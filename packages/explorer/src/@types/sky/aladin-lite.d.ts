// Aladin Lite 3.9.5 ships no types; this declares only the calls the sky adapter makes.
declare module 'aladin-lite' {
    import type { Vec2 } from '@roman-explorer/shared/@types/math/Vec2';

    /**
     * A vector shape Aladin draws in an overlay, from `A.polygon` or `A.polyline`.
     * Branded, so only Aladin's factories make one.
     */
    export type AladinShape = {
        readonly __shape: unique symbol;
        // Aladin's click and hover hit test; overriding it to false makes a shape inert.
        isInStroke: (...args: unknown[]) => boolean;
    };

    /**
     * A layer of vector shapes on the sky, from `A.graphicOverlay`.
     * `hide` and `show` keep its shapes; only `removeAll` drops them.
     */
    export type AladinOverlay = {
        addFootprints(shapes: AladinShape[]): void;
        removeAll(): void;
        hide(): void;
        show(): void;
    };

    /**
     * A set of point sources on the sky, from `A.catalog`.
     * Used here only to draw the constellation names as labels.
     */
    export type AladinCatalog = {
        addSources(sources: AladinSource[]): void;
        hide(): void;
        show(): void;
    };

    /**
     * One point in a catalog, from `A.source(ra, dec, data)` in degrees.
     * Branded, so only Aladin's factory makes one.
     */
    export type AladinSource = { readonly __source: unique symbol };

    /**
     * A MOC coverage map drawn as a sky layer, from `A.MOCFromJSON`.
     * `opacity` is an accessor, the only way to fade it: a MOC has no setOpacity.
     */
    export type AladinMoc = { readonly __moc: unique symbol; opacity: number };

    /**
     * An image layer: the base survey, or a PNG placed on the sky with `A.image`.
     * `setOpacity` takes 0–1.
     */
    export type AladinImage = { setOpacity(opacity: number): void };

    /**
     * The box Aladin's rect selector reports when a box select ends, in screen pixels.
     * The adapter reads it as a PixelRect.
     */
    export type AladinSelection = { x: number; y: number; w: number; h: number };

    /**
     * A drag's pending move, from the last applied point to the newest.
     * The next frame applies and clears it.
     */
    export type AladinPan = { s1: unknown; s2: unknown };

    /**
     * One Aladin Lite widget, built into a host element by `A.aladin`.
     * Sky positions are [ra, dec] degrees; `fovDeg` is the field of view in degrees.
     */
    export type AladinInstance = {
        /**
         * Internal. `pan`: touched only by keepPanStart. `width`/`height`: the view in CSS px, floored from its
         * div. `catalogCanvas`: the 2D canvas above the WebGL sky, below Aladin's vectors and UI.
         */
        view: {
            pan: AladinPan | null;
            readonly width: number;
            readonly height: number;
            readonly catalogCanvas: HTMLCanvasElement;
        };
        addOverlay(overlay: AladinOverlay): void;
        addCatalog(catalog: AladinCatalog): void;
        getBaseImageLayer(): AladinImage;
        addMOC(moc: AladinMoc): void;
        setOverlayImageLayer(image: AladinImage, layer: string): void;
        /** Returns nothing, and does nothing for a layer that has not registered yet (it registers only after it has loaded). */
        removeImageLayer(layer: string): void;
        getRaDec(): Vec2;
        /** [width, height] of the view in degrees. */
        getFov(): Vec2;
        gotoObject(
            name: string,
            callbacks: { success: (raDec: Vec2) => void; error: () => void },
        ): void;
        gotoRaDec(ra: number, dec: number): void;
        setFoV(fovDeg: number): void;
        /** Degrees from the view's up to north; it drifts as the centre moves, even on a plain pan. */
        getRotation(): number;
        setRotation(deg: number): void;
        on(event: 'zoomChanged', callback: (fovDeg: number) => void): void;
        on(event: 'positionChanged', callback: () => void): void;
        on(
            event: 'mouseMove',
            callback: (e: { ra: number | null; dec: number | null }) => void,
        ): void;
        on(
            event: 'click',
            callback: (e: { ra: number; dec: number; isDragging: boolean }) => void,
        ): void;
        fire(event: 'default'): void;
        /** Enters the box selector; unlike `select` it is synchronous, so a mousedown right behind it starts the box. */
        fire(
            event: 'selectstart',
            options: { mode: 'rect'; callback: (selection: AladinSelection) => void },
        ): void;
        showReticle(show: boolean): void;
        pix2world(x: number, y: number): Vec2 | undefined;
        /** CSS px in the view; read only by the GPU check, as the projection the overlay must match. */
        world2pix(ra: number, dec: number): Vec2 | undefined;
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
        /** Aladin pings its home server on startup (a 404 today); off, so a visit reports nowhere. */
        log?: boolean;
        showReticle?: boolean;
        backgroundColor?: string;
    };

    type ImageOptions = {
        name: string;
        imgFormat: 'png';
        wcs: Record<string, number | string>;
        opacity: number;
        successCallback: () => void;
        errorCallback: (error: unknown) => void;
    };

    type ShapeOptions = { color?: string; lineWidth?: number; fillColor?: string; fill?: boolean };

    const A: {
        init: Promise<void>;
        aladin(element: HTMLElement, options: AladinOptions): AladinInstance;
        graphicOverlay(options: ShapeOptions & { name?: string }): AladinOverlay;
        MOCFromJSON(
            moc: Record<string, number[]>,
            options: { name?: string; color?: string; opacity?: number; fill?: boolean },
        ): AladinMoc;
        image(url: string, options: ImageOptions): AladinImage;
        polyline(vertices: Vec2[], options?: ShapeOptions): AladinShape;
        catalog(options: {
            name: string;
            sourceSize?: number;
            displayLabel?: boolean;
            labelColumn?: string;
            labelColor?: string;
            labelFont?: string;
            readOnly?: boolean;
        }): AladinCatalog;
        source(ra: number, dec: number, data: Record<string, string>): AladinSource;
        polygon(vertices: Vec2[], options?: ShapeOptions): AladinShape;
    };
    export default A;
}
