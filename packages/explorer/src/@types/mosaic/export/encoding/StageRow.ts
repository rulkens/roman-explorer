import type { RenderStage } from '../RenderStage';

/**
 * A per-kind table: one entry per RenderStage kind, each handed its own narrowed stage.
 * How an encoder says what differs between a filter and the composite; read through byStage.
 */
export type StageRow<R> = {
    [K in RenderStage['kind']]: (stage: Extract<RenderStage, { kind: K }>) => R;
};
