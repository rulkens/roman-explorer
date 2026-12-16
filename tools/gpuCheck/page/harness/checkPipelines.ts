import {
    accumulatePipeline,
    anchorPipeline,
    chromaPipelines,
    compositePipeline,
    histogramCountPipeline,
    localContrastPipelines,
    outputPipeline,
    resolvePipeline,
} from '../../../../packages/explorer/src/services/mosaicOverlay/gpu/pipelines';
import { outputGroupLayout } from '../../../../packages/explorer/src/services/mosaicOverlay/gpu/passes/outputGroupLayout';
import { GROUP_TARGET } from '../../../../packages/explorer/src/services/mosaicOverlay/mosaicOverlay.constants';
import type { CheckPipelines } from '../../@types/CheckPipelines';

/** Runs in the page: the frame renderer's pipelines, the output pass onto `format`. A check builds them once, not per case. */
export function checkPipelines(device: GPUDevice, format: GPUTextureFormat): CheckPipelines {
    const outputLayout = outputGroupLayout(device);
    return {
        accumulate: accumulatePipeline(device, GROUP_TARGET),
        composite: compositePipeline(device),
        resolve: resolvePipeline(device),
        format,
        output: outputPipeline(device, format, outputLayout),
        outputLayout,
        histogramCount: histogramCountPipeline(device, outputLayout),
        blurs: localContrastPipelines(device),
        chroma: chromaPipelines(device),
        anchor: anchorPipeline(device),
    };
}
