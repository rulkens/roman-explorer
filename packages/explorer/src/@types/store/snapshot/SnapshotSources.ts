import type { Skycell } from '@roman-explorer/data/skycells/Skycell';
import type { MixLayer } from '@roman-explorer/shared/@types/processingRecipe/MixLayer';
import type { ProcessingRecipe } from '@roman-explorer/shared/@types/processingRecipe/ProcessingRecipe';
import type { MosaicDisplay } from '../../mosaic/display/MosaicDisplay';
import type { ExportEstimate } from '../../mosaic/export/estimate/ExportEstimate';
import type { ExportRequest } from '../../mosaic/export/ExportRequest';
import type { ExportDelivery } from '../../mosaic/export/files/ExportDelivery';
import type { OverlayView } from '../../overlay/OverlayView';
import type { Selection } from '../../selection/Selection';
import type { LayersState } from '../slices/LayersState';
import type { MosaicState } from '../slices/MosaicState';

/**
 * What buildSnapshot reads, each from its selector or service as snapshotSourcesSaga gathers it.
 * `source` is the recipe `current` came from, undefined once deleted; `mix` the area's effective mix;
 * `delivery` how the chosen format would arrive, null where export is not supported.
 */
export type SnapshotSources = {
    when: string;
    view: OverlayView;
    selection: Selection;
    skycells: Skycell[];
    recipe: ProcessingRecipe;
    source: ProcessingRecipe | undefined;
    saved: Record<string, ProcessingRecipe>;
    modified: boolean;
    mix: MixLayer[];
    display: MosaicDisplay;
    layers: LayersState;
    request: ExportRequest;
    estimate: ExportEstimate | null;
    delivery: ExportDelivery | null;
    mosaic: MosaicState;
};
