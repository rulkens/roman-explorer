/**
 * One reason a processing recipe file cannot be used, in the reader's words: names the step and the fix.
 * `step` is the index in the file's steps list, null for the file as a whole.
 */
export type ProcessingRecipeIssue = { step: number | null; message: string };
