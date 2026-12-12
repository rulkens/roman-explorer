import A from 'aladin-lite';
import type { AladinInstance } from 'aladin-lite';
import { MOC_COLOR, MOC_NAME, MOC_OPACITY } from './coverageLayer.constants';

/** MOCFromURL only reads FITS; ours is JSON, so it is fetched and handed over parsed. */
export async function showCoverage(aladin: AladinInstance, mocUrl: string): Promise<void> {
    const moc = await (await fetch(mocUrl)).json();
    const options = { name: MOC_NAME, color: MOC_COLOR, opacity: MOC_OPACITY, fill: true };
    aladin.addMOC(A.MOCFromJSON(moc, options));
}
