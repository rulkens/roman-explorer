import type { RenderStage } from '../../../../../@types/mosaic/export/RenderStage';
import { STAGE_NAME } from '../../export.constants';
import { byStage } from '../byStage';
import { TIFF_EXTENSION } from './tiff.constants';

/** A stage's TIFF in the set: `<baseName>_<filter>.tif` or `<baseName>_composite.tif`; the script opens these names. */
export function tiffFileName(baseName: string, stage: RenderStage): string {
    return `${baseName}_${byStage(STAGE_NAME, stage)}${TIFF_EXTENSION}`;
}
