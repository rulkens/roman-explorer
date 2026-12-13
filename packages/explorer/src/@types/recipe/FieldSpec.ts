import type { FilterNormalise } from '@roman-explorer/shared/@types/recipe/FilterNormalise';
import type { ChoiceOption } from './ChoiceOption';

/**
 * One control in the step editor, bound to a step's param by `key`.
 * A slider, a choice, or a per-filter table of numbers or colours.
 * A number's `min` and `max` also bound what `parseRecipe` accepts.
 * `filterNumbers` edits one `FilterNormalise` entry, named by `field`, per filter.
 * Its values must be finite and, given `above`, strictly greater than it.
 */
export type FieldSpec =
    | {
          type: 'number';
          key: string;
          label: string;
          min: number;
          max: number;
          step: number;
          scale: 'linear' | 'log';
          unit?: string;
      }
    | { type: 'choice'; key: string; label: string; options: ChoiceOption[] }
    | {
          type: 'filterNumbers';
          key: string;
          label: string;
          field: keyof FilterNormalise;
          above?: number;
      }
    | { type: 'filterColours'; key: string; label: string };
