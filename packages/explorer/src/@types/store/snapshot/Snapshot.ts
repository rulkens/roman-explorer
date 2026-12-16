import type { FilterId } from '@roman-explorer/shared/@types/filters/FilterId';
import type { MixLayer } from '@roman-explorer/shared/@types/processingRecipe/MixLayer';
import type { ProcessingRecipe } from '@roman-explorer/shared/@types/processingRecipe/ProcessingRecipe';
import type { LayerId } from '../../layers/LayerId';
import type { MosaicDisplay } from '../../mosaic/display/MosaicDisplay';
import type { ExportProblem } from '../../mosaic/export/ExportProblem';
import type { ExportRequest } from '../../mosaic/export/ExportRequest';
import type { ExportDelivery } from '../../mosaic/export/files/ExportDelivery';
import type { MosaicState } from '../slices/MosaicState';
import type { OverlayView } from '../../overlay/OverlayView';
import type { Selection } from '../../selection/Selection';

/**
 * What the explorer would draw and export right now, written for Claude to read (`.claude/desk/snapshot.json`).
 * `camera` is the overlay's view: centre [ra, dec] and angles in degrees, size in CSS px. `selection.coadds` are the
 * resolved skycells' coadd fileSetNames by filter. `view` is what restyles the mosaic outside the recipe: the area's
 * effective mix, the mosaic's opacity, the sky layers and the drawn row. `coldBuildLevel` is null for a capped area.
 * The dev server adds `server`: its git branch and head, and the level manifest version.
 */
export type Snapshot = {
    when: string;
    camera: OverlayView;
    selection: { stored: Selection; skycells: string[]; coadds: Record<string, string[]> };
    recipe: {
        current: ProcessingRecipe;
        source: { id: string; kind: 'preset' | 'saved' | 'deleted' };
        modified: boolean;
    };
    view: {
        mix: MixLayer[];
        mosaicOpacity: number;
        layers: Record<LayerId, boolean>;
        display: MosaicDisplay;
    };
    export: ExportRequest & {
        filters: FilterId[];
        delivery: ExportDelivery | null;
        estimate: {
            baseName: string;
            files: { name: string; size: number }[];
            total: number;
            problem: ExportProblem | null;
        } | null;
    };
    mosaic: Pick<MosaicState, 'status' | 'done' | 'total' | 'failed'> & {
        coldBuildLevel: number | null;
    };
};
