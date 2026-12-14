import type { FilterNormalise } from '@roman-explorer/shared/@types/processingRecipe/FilterNormalise';

/**
 * One control in the step editor, bound to a step's param by `key`.
 * A slider, a choice, a tone curve, or a per-filter table of numbers.
 * A number's `min` and `max` also bound what `parseProcessingRecipe` accepts.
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
          /** Hidden unless the step's `key` field equals `equals`. */
          showWhen?: { key: string; equals: string };
          /** A tip on the field while it is disabled: why it does nothing, and what draws instead. */
          disabledNote?: string;
          /** A trim's identity: the slider shows a signed value and a tick here, and a double-click returns to it. */
          neutral?: number;
          /** A tip on the slider while it is enabled: its unit and range. */
          hint?: string;
      }
    | {
          type: 'choice';
          key: string;
          label: string;
          /** Every value a file may hold; the parser checks against it. `hint` is a tip on the option. */
          options: { value: string; label: string; hint?: string }[];
          /** The editor offers only the filters in the area's mix. */
          mixedOnly?: boolean;
          /** A tip on the closed control while its value is not among those offered (`offered`, the option values
           * shown: for a `mixedOnly` choice, the mixed filters): what draws instead. */
          unlistedNote?: (value: string, offered: string[]) => string;
      }
    | {
          type: 'filterNumbers';
          key: string;
          label: string;
          field: keyof FilterNormalise;
          above?: number;
      }
    /** CURVE_KNOTS output levels (`ToneStep.curve`). */
    | { type: 'curve'; key: string; label: string };
