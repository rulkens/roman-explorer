import type { OverlayView } from '../../overlay/OverlayView';
import type { ExportFormat } from './ExportFormat';
import type { RenderStage } from './RenderStage';

/**
 * What one export renders and writes; the pure output of planExport.
 * `baseName` is `roman_<ra>_<dec>_L<level>`, from the frame centre.
 * `frame` is the whole picture: AIT at the outline's centre, rotation 0, dpr 1, size in px.
 * `stages` are the exported filters in recipe order, then the composite.
 * `tilePx` is EXPORT_TILE_PX: a tile's edge and a band's rows; the last band and tile may be shorter.
 */
export type ExportPlan = {
    format: ExportFormat;
    level: number;
    baseName: string;
    frame: OverlayView;
    stages: RenderStage[];
    tilePx: number;
};
