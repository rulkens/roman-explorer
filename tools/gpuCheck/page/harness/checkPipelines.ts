import {
    accumulatePipeline,
    anchorPipeline,
    chromaPipelines,
    compositePipeline,
    localContrastPipelines,
    outputPipeline,
    resolvePipeline,
} from '../../../../packages/explorer/src/services/mosaicOverlay/gpu/pipelines';
import { GROUP_TARGET } from '../../../../packages/explorer/src/services/mosaicOverlay/mosaicOverlay.constants';
import type { CheckPipelines } from '../../@types/CheckPipelines';

/** Runs in the page: the frame loop's pipelines, the output pass onto `format`. A check builds them once, not per case. */
export function checkPipelines(device: GPUDevice, format: GPUTextureFormat): CheckPipelines {
    return {
        accumulate: accumulatePipeline(device, GROUP_TARGET),
        composite: compositePipeline(device),
        resolve: resolvePipeline(device),
        format,
        output: outputPipeline(device, format),
        blurs: localContrastPipelines(device),
        chroma: chromaPipelines(device),
        anchor: anchorPipeline(device),
    };
}
