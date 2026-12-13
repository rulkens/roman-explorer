import type { MixLayer } from './MixLayer';
import type { Step } from './Step';

/**
 * The persisted render processing recipe (versioned JSON); a version 1 file is upgraded when parsed.
 * `mix` is in filter-id order, or null: each area then shows its default filters.
 * Steps run in a fixed order and each kind appears at most once.
 */
export type ProcessingRecipe = {
    version: 2;
    id: string;
    name: string;
    updatedAt: string;
    mix: MixLayer[] | null;
    steps: Step[];
};
