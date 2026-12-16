import type { RenderStage } from '../../../../@types/mosaic/export/RenderStage';
import type { StageRow } from '../../../../@types/mosaic/export/encoding/StageRow';

/** The row's entry for the stage's kind, applied to the stage. */
export function byStage<K extends RenderStage['kind'], R>(
    row: StageRow<R>,
    stage: Extract<RenderStage, { kind: K }>,
): R {
    return row[stage.kind](stage);
}
