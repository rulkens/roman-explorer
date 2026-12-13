import type { FramePasses } from '../../../packages/explorer/src/services/mosaicOverlay/@types/FramePasses';

/** The overlay's pipelines, compiled once per check; `output` writes the check's target format, `blurs` are the base
 * view's across and down passes. */
export type CheckPipelines = Pick<FramePasses, 'accumulate' | 'composite' | 'resolve'> & {
    output: GPURenderPipeline;
    blurs: GPURenderPipeline[];
};
