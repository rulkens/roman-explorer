/**
 * Which group a render step is listed under in the step editor; each StepDef carries one.
 * `quick` is the look's trims, listed first and under no heading: the control to reach for before the rest.
 * The others name what a step works on: the filters' input, their colour, the finished picture.
 */
export type StepType = 'quick' | 'input' | 'colour' | 'finish';
