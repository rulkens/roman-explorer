import type { ExportPlan } from '../../../../../@types/mosaic/export/ExportPlan';
import type { StackLayer } from '../../../../../@types/mosaic/export/StackLayer';
import template from './photoshopScript.jsx?raw';
import { PHOTOSHOP_RGB_SCALE } from '../../export.constants';
import { SCRIPT_COMPOSITE_TOKEN, SCRIPT_LAYERS_TOKEN } from './tiff.constants';
import { tiffFileName } from './tiffFileName';

/** The stacking script: the template with the file names, the stack bottom to top and each hue filled in. */
export function photoshopScript(plan: ExportPlan, stack: StackLayer[]): string {
    const layers = stack.map(({ filter, rgb }) => ({
        file: tiffFileName(plan.baseName, { kind: 'filter', filter }),
        name: filter,
        rgb: rgb.map((c) => Math.round(c * PHOTOSHOP_RGB_SCALE)),
    }));
    // Function replacers: a `$` in a name must not read as a replacement pattern.
    return template
        .replace(SCRIPT_COMPOSITE_TOKEN, () =>
            JSON.stringify(tiffFileName(plan.baseName, { kind: 'composite' })),
        )
        .replace(SCRIPT_LAYERS_TOKEN, () => JSON.stringify(layers));
}
