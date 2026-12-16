import type { MosaicDisplay } from '../../../@types/mosaic/display/MosaicDisplay';
import type { RenderStage } from '../../../@types/mosaic/export/RenderStage';
import { soloDisplay } from './soloDisplay';

/** The row a stage renders: the composite draws the frozen row as it is, a filter its solo. */
export function stageDisplay(display: MosaicDisplay, stage: RenderStage): MosaicDisplay {
    switch (stage.kind) {
        case 'composite':
            return display;
        case 'filter':
            return soloDisplay(display, stage.filter);
    }
}
