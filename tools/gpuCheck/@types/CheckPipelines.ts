import type { FramePasses } from '../../../packages/explorer/src/services/mosaicOverlay/@types/FramePasses';
import type { OutputPasses } from '../../../packages/explorer/src/services/mosaicOverlay/@types/OutputPasses';

/** The overlay's pipelines, compiled once per check; `output` writes the check's target format. */
export type CheckPipelines = Pick<FramePasses, 'accumulate' | 'composite' | 'resolve'> &
    Pick<OutputPasses, 'output'>;
