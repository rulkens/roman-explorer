import type { FilterId } from '@roman-explorer/shared/@types/filters/FilterId';
import type { RenderStage } from '../../../../@types/mosaic/export/RenderStage';
import { byStage } from '../../../../utils/mosaic/export/encoding/byStage';

/** The filters a stage draws, so the chunks it needs: a filter its own, the composite every filter of the mix. */
export function stageFilters(stage: RenderStage, mixFilters: FilterId[]): FilterId[] {
    return byStage({ filter: ({ filter }) => [filter], composite: () => mixFilters }, stage);
}
