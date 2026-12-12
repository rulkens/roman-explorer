import type { FilterNormalise } from '@roman-explorer/shared/@types/recipe/FilterNormalise';
import type { ChoiceOption } from './ChoiceOption';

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
          /** Hidden unless the step's `key` field equals `equals`. */
          showWhen?: { key: string; equals: string };
      }
    | { type: 'choice'; key: string; label: string; options: ChoiceOption[] }
    | { type: 'filterNumbers'; key: string; label: string; field: keyof FilterNormalise }
    | { type: 'filterColours'; key: string; label: string };
