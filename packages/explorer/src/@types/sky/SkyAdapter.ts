import type { Skycell } from '@roman-explorer/data/skycells/Skycell';
import type { LayerId } from '../layers/LayerId';
import type { MosaicTile } from '../mosaic/MosaicTile';
import type { OverlayHost } from '../overlay/OverlayHost';
import type { SkyEvent } from './SkyEvent';
import type { SkyView } from './SkyView';
import type { ViewLink } from './ViewLink';

/** The one imperative handle on the sky widget; everything else reaches Aladin through it. */
export type SkyAdapter = {
    /** One overlay per colour, so a filter count costs one overlay. Replaces earlier outlines. */
    drawOutlines(skycells: Skycell[], colorOf: (s: Skycell) => string): void;
    /** Adds the Roman coverage (a MocsByCount JSON at `mocUrl`) as a layer under the outlines. */
    showCoverage(mocUrl: string): Promise<void>;
    /**
     * Fades the coverage layer: `opacity` 0 to 1 scales the layer's own full opacity. Safe before
     * the layer has loaded; it then applies on arrival.
     */
    setCoverageOpacity(opacity: number): void;
    /** Adds tiles over the sky; resolves once Aladin has loaded them. Earlier tiles stay until `clearMosaic`. */
    showMosaic(tiles: MosaicTile[], opacity: number): Promise<void>;
    setMosaicOpacity(opacity: number): void;
    clearMosaic(): void;
    getView(): SkyView;
    /** Points the widget at `view`; it reports a `view` event like any move. */
    setView(view: ViewLink): void;
    setHighlight(skycells: Skycell[]): void;
    /** Outlines and fills the whole skycell under the pointer; null clears it. */
    setHover(skycell: Skycell | null): void;
    /** Shows or hides one sky layer; the store owns the choice, the adapter keeps no copy of it. */
    setLayerVisible(id: LayerId, visible: boolean): void;
    /** Centres the view on a named object; rejects when Sesame cannot resolve the name. */
    gotoName(name: string): Promise<void>;
    subscribe(listener: (e: SkyEvent) => void): () => void;
    /** Where the WebGPU mosaic sits in the view and what it reads each frame. */
    readonly overlayHost: OverlayHost;
};
