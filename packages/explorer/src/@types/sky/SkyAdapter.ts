import type { Skycell } from '@roman-explorer/data/skycells/Skycell';
import type { SkyEvent } from './SkyEvent';

/** The one imperative handle on the sky widget; everything else reaches Aladin through it. */
export type SkyAdapter = {
    /** One overlay per colour, so a filter count costs one overlay. Replaces earlier outlines. */
    drawOutlines(skycells: Skycell[], colorOf: (s: Skycell) => string): void;
    /** Adds the Roman coverage MOC (a JSON MOC at `mocUrl`) as a layer under the outlines. */
    showCoverage(mocUrl: string): Promise<void>;
    setHighlight(skycells: Skycell[]): void;
    /** Arms one rectangle drag; it emits an `area` event, or nothing if a corner is off the projection (the tool stays armed). */
    beginAreaSelect(): void;
    endAreaSelect(): void;
    /** Centres the view on a named object; rejects when Sesame cannot resolve the name. */
    gotoName(name: string): Promise<void>;
    subscribe(listener: (e: SkyEvent) => void): () => void;
};
