import type { FilterNormalise } from '@roman-explorer/shared/@types/recipe/FilterNormalise';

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
          /** Under the field while it is disabled: why it does nothing, and what draws instead. */
          disabledNote?: string;
      }
    | { type: 'choice'; key: string; label: string; options: { value: string; label: string }[] }
    | { type: 'filterNumbers'; key: string; label: string; field: keyof FilterNormalise }
    | { type: 'filterColours'; key: string; label: string }
    /** CURVE_KNOTS output levels (`ToneStep.curve`). */
    | { type: 'curve'; key: string; label: string };
