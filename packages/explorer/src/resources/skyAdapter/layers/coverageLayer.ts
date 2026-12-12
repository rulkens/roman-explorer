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
    const apply = () => moc?.setOpacity(MOC_OPACITY * scale);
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
