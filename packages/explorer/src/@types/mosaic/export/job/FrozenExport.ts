import type { FilterId } from '@roman-explorer/shared/@types/filters/FilterId';
import type { MosaicDisplay } from '../../display/MosaicDisplay';
import type { OverlayScene } from '../../../overlay/OverlayScene';
import type { Encoder } from '../encoding/Encoder';
import type { ExportPlan } from '../ExportPlan';

/**
 * One export as frozen when it starts (freezeExportSaga): the job never follows a later change to the selection or
 * the recipe. `display` is the composite's row, `filters` every filter of the mix in order (the composite draws them
 * all), `scene` the area's coadds; fetchManifestsSaga fills in their manifests at the plan's level.
 */
export type FrozenExport = {
    plan: ExportPlan;
    encoder: Encoder;
    display: MosaicDisplay;
    filters: FilterId[];
    scene: OverlayScene;
};
