/**
 * How a step-editor field renders, from `fieldState`.
 * `disabled`: the processing recipe asks for it, but what draws does not use it (data is missing, drawnStep).
 * `hidden`: neither the processing recipe nor what draws uses it.
 */
export type FieldState = 'shown' | 'disabled' | 'hidden';
