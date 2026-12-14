/**
 * One named gpu-check result, drawn on the real GPU in the page and printed as PASS or FAIL.
 * `detail` says what was measured, pass or fail. `skipped` (with `pass` true) prints SKIP: the device lacks what the
 * check needs, which is no failure.
 */
export type GpuCheckResult = { name: string; pass: boolean; detail: string; skipped?: boolean };
