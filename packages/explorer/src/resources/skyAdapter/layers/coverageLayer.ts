import A from 'aladin-lite';
import type { AladinInstance, AladinMoc } from 'aladin-lite';
import { MOC_COLOR, MOC_NAME, MOC_OPACITY } from './coverageLayer.constants';

export type CoverageLayer = {
    show(mocUrl: string): Promise<void>;
    setOpacity(opacity: number): void;
};

export function createCoverageLayer(aladin: AladinInstance): CoverageLayer {
    let moc: AladinMoc | null = null;
    let scale = 1;
    let queued = false;
    // View events fire inside Aladin's wasm call, and its MOC setter re-enters wasm ("recursive
    // use of an object"), so the write waits for the next frame; that also coalesces a zoom's burst.
    const apply = () => {
        if (queued) return;
        queued = true;
        requestAnimationFrame(() => {
            queued = false;
            if (moc) moc.opacity = MOC_OPACITY * scale; // an accessor; MOCs have no setOpacity
        });
    };
    return {
        // MOCFromURL only reads FITS; ours is JSON, so it is fetched and handed over parsed.
        async show(mocUrl) {
            const json = await (await fetch(mocUrl)).json();
            const options = { name: MOC_NAME, color: MOC_COLOR, opacity: MOC_OPACITY, fill: true };
            moc = A.MOCFromJSON(json, options);
            aladin.addMOC(moc);
            apply();
        },
        setOpacity(opacity) {
            scale = opacity;
            apply();
        },
    };
}
