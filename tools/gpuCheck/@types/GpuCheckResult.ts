/**
 * One named gpu-check result, drawn on the real GPU in the page and printed as PASS or FAIL.
 * `detail` says what was measured, pass or fail.
 */
export type GpuCheckResult = { name: string; pass: boolean; detail: string };
