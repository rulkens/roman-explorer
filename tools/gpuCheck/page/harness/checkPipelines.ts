import {
    accumulatePipeline,
    anchorPipeline,
    blurPipelines,
    compositePipeline,
    outputPipeline,
    resolvePipeline,
} from '../../../../packages/explorer/src/services/mosaicOverlay/gpu/pipelines';
import {
    CHROMA_TARGET,
    GROUP_TARGET,
    LOCAL_CONTRAST_TARGET,
} from '../../../../packages/explorer/src/services/mosaicOverlay/mosaicOverlay.constants';
import {
    CHROMA_WGSL,
    LOCAL_CONTRAST_WGSL,
} from '../../../../packages/explorer/src/services/mosaicOverlay/shaders/overlayShaders.constants';
import type { CheckPipelines } from '../../@types/CheckPipelines';

/** Runs in the page: the frame loop's pipelines, the output pass onto `format`. A check builds them once, not per case. */
export function checkPipelines(device: GPUDevice, format: GPUTextureFormat): CheckPipelines {
    return {
        accumulate: accumulatePipeline(device, GROUP_TARGET),
        composite: compositePipeline(device),
        resolve: resolvePipeline(device),
        format,
        output: outputPipeline(device, format),
        blurs: blurPipelines(device, LOCAL_CONTRAST_WGSL, LOCAL_CONTRAST_TARGET.format),
        chroma: blurPipelines(device, CHROMA_WGSL, CHROMA_TARGET.format),
        anchor: anchorPipeline(device),
    };
}
