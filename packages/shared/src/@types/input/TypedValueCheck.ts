/**
 * Text typed in a slider's box, checked against its range.
 * `value` is the stored value; the other kinds say why it cannot be committed.
 * The range is checked in stored units, after converting from shown ones.
 */
export type TypedValueCheck =
    | { kind: 'valid'; value: number }
    | { kind: 'incomplete' }
    | { kind: 'notNumber' }
    | { kind: 'outOfRange' };
