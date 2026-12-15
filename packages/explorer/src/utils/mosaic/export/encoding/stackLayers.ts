import type { FilterId } from '@roman-explorer/shared/@types/filters/FilterId';
import type { Vec3 } from '@roman-explorer/shared/@types/math/Vec3';
import type { ExportPlan } from '../../../../@types/mosaic/export/ExportPlan';
import type { StackLayer } from '../../../../@types/mosaic/export/StackLayer';

/** The plan's filter stages bottom to top, each with the area's hue for its filter. */
export function stackLayers(plan: ExportPlan, colours: Record<FilterId, Vec3>): StackLayer[] {
    return plan.stages.flatMap((stage): StackLayer[] => {
        switch (stage.kind) {
            case 'filter':
                return [{ filter: stage.filter, rgb: colours[stage.filter] }];
            case 'composite':
                return [];
        }
    });
}
