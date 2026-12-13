import type { MixLayer } from './MixLayer';
import type { Step } from './Step';

/**
 * The persisted render recipe (versioned JSON). `mix` is in filter-id order, or null: each area shows its
 * default three filters. Steps run in a fixed order and each kind appears at most once.
 */
export type Recipe = {
    version: 2;
    id: string;
    name: string;
    updatedAt: string;
    mix: MixLayer[] | null;
    steps: Step[];
};
