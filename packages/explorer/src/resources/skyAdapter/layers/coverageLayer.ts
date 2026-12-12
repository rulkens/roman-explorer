import A from 'aladin-lite';
import type { Moc } from '@roman-explorer/data/skycells/Moc';
import type { AladinInstance, AladinMoc } from 'aladin-lite';
import { filterCountColor } from '../../../utils/skycells/filterCountColor';
import { MOC_NAME_PREFIX, MOC_OPACITY } from './coverageLayer.constants';

export type CoverageLayer = {
    show(mocUrl: string): Promise<void>;
    setOpacity(opacity: number): void;
    setVisible(visible: boolean): void;
};

export function createCoverageLayer(aladin: AladinInstance): CoverageLayer {
    let mocs: AladinMoc[] = [];
    let scale = 1;
    let visible = true;
    let queued = false;
    // View events fire inside Aladin's wasm call, and its MOC setter re-enters wasm ("recursive
    // use of an object"), so the write waits for the next frame; that also coalesces a zoom's burst.
    const apply = () => {
        if (queued) return;
        queued = true;
        requestAnimationFrame(() => {
            queued = false;
            for (const moc of mocs) moc.opacity = visible ? MOC_OPACITY * scale : 0; // an accessor; MOCs have no setOpacity
        });
    };
    return {
        // MOCFromURL only reads FITS; ours is JSON, so it is fetched and handed over parsed.
        // The file holds one MOC per filter count, each drawn in that count's outline colour.
        async show(mocUrl) {
            const byCount: { [count: string]: Moc } = await (await fetch(mocUrl)).json();
            mocs = Object.entries(byCount).map(([count, json]) => {
                const color = filterCountColor(Number(count));
                const moc = A.MOCFromJSON(json, {
                    name: MOC_NAME_PREFIX + count,
                    color,
                    opacity: MOC_OPACITY,
                    fill: true,
                });
                aladin.addMOC(moc);
                return moc;
            });
            apply();
        },
        setOpacity(opacity) {
            scale = opacity;
            apply();
        },
        // Opacity 0 rather than removing the MOCs: they stay loaded, so toggling back is instant.
        setVisible(next) {
            visible = next;
            apply();
        },
    };
}
