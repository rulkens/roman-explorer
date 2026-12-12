import type { Skycell } from '@roman-explorer/data/skycells/Skycell';
import type { LayerId } from '../layers/LayerId';
import type { MosaicTile } from '../mosaic/MosaicTile';
import type { SkyEvent } from './SkyEvent';
import type { SkyView } from './SkyView';
import type { ViewLink } from './ViewLink';

/** The one imperative handle on the sky widget; everything else reaches Aladin through it. */
export type SkyAdapter = {
    /** One overlay per colour, so a filter count costs one overlay. Replaces earlier outlines. */
    drawOutlines(skycells: Skycell[], colorOf: (s: Skycell) => string): void;
    /** Adds the Roman coverage MOC (a JSON MOC at `mocUrl`) as a layer under the outlines. */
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
    /** The live view, read from the widget on demand. */
    getView(): SkyView;
    /** Points the widget at `view`; it reports a `view` event like any move. */
    setView(view: ViewLink): void;
    setHighlight(skycells: Skycell[]): void;
    /** Outlines and fills the whole skycell under the pointer; null clears it. */
    setHover(skycell: Skycell | null): void;
    /** Shows or hides one sky layer; the store owns the choice, the adapter keeps no copy of it. */
    setLayerVisible(id: LayerId, visible: boolean): void;
    /** Arms one rectangle drag; it emits an `area` event, or nothing if a corner is off the projection (the tool stays armed). */
    beginAreaSelect(): void;
    endAreaSelect(): void;
    /** Centres the view on a named object; rejects when Sesame cannot resolve the name. */
    gotoName(name: string): Promise<void>;
    subscribe(listener: (e: SkyEvent) => void): () => void;
};
